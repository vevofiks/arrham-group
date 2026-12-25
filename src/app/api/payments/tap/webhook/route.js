import { NextResponse } from "next/server";
import {
  decrementOrderStockOnce,
  getOrderByChargeId,
  getOrderById,
  updateOrder,
} from "@/lib/storeRepo";
import {
  extractTapSummary,
  mapTapStatusToPaymentStatus,
  verifyTapWebhookSignature,
} from "@/lib/tapPayments";

export async function POST(request) {
  try {
    const payload = await request.json();
    const receivedHash = request.headers.get("hashstring") || "";

    if (!verifyTapWebhookSignature(payload, receivedHash)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const chargeId = payload?.id;
    const orderNumber = payload?.metadata?.orderNumber || payload?.reference?.order;

    let order = null;
    if (chargeId) ({ order } = await getOrderByChargeId(chargeId));
    if (!order && orderNumber) ({ order } = await getOrderById(orderNumber));

    if (!order) {
      return NextResponse.json({ received: true, matched: false });
    }

    const paymentStatus = mapTapStatusToPaymentStatus(payload?.status);
    const nextOrderStatus =
      paymentStatus === "paid" && order.orderStatus === "pending"
        ? "confirmed"
        : order.orderStatus;

    let { order: updated } = await updateOrder(order._id, {
      $set: {
        "payment.chargeId": chargeId || order.payment.chargeId,
        "payment.gatewayStatus": payload?.status || order.payment.gatewayStatus,
        "payment.status": paymentStatus,
        "payment.paidAt":
          paymentStatus === "paid"
            ? order.payment?.paidAt || new Date().toISOString()
            : order.payment?.paidAt || null,
        "payment.rawSummary": extractTapSummary(payload, order.payment.methodId),
        orderStatus: nextOrderStatus,
      },
    });

    if (paymentStatus === "paid") {
      updated = await decrementOrderStockOnce(updated);
    }

    return NextResponse.json({ received: true, matched: true, status: paymentStatus });
  } catch (error) {
    console.error("POST /api/payments/tap/webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
