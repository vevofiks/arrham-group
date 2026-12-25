import { NextResponse } from "next/server";
import {
  decrementOrderStockOnce,
  getOrderByChargeId,
  getOrderById,
  updateOrder,
} from "@/lib/storeRepo";
import {
  extractTapSummary,
  isTapConfigured,
  mapTapStatusToPaymentStatus,
  retrieveTapCharge,
} from "@/lib/tapPayments";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get("orderNumber") || "";
    const tapId = searchParams.get("tap_id") || searchParams.get("chargeId") || "";

    let order = null;
    if (orderNumber) {
      ({ order } = await getOrderById(orderNumber));
    }
    if (!order && tapId) {
      ({ order } = await getOrderByChargeId(tapId));
    }
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const chargeId = tapId || order.payment?.chargeId;

    // Verify with Tap API for both test (sk_test_) and live (sk_live_) charges
    if (
      isTapConfigured() &&
      chargeId &&
      (order.payment?.mode === "live" || order.payment?.mode === "test")
    ) {
      const charge = await retrieveTapCharge(chargeId);
      const paymentStatus = mapTapStatusToPaymentStatus(charge.status);
      const nextOrderStatus =
        paymentStatus === "paid" && order.orderStatus === "pending"
          ? "confirmed"
          : order.orderStatus;

      let { order: updated } = await updateOrder(order._id, {
        $set: {
          "payment.chargeId": charge.id,
          "payment.gatewayStatus": charge.status,
          "payment.status": paymentStatus,
          "payment.paidAt":
            paymentStatus === "paid"
              ? order.payment?.paidAt || new Date().toISOString()
              : order.payment?.paidAt || null,
          "payment.rawSummary": extractTapSummary(charge, order.payment.methodId),
          orderStatus: nextOrderStatus,
        },
      });

      if (paymentStatus === "paid") {
        updated = await decrementOrderStockOnce(updated);
      }

      return NextResponse.json({ order: updated, verified: true });
    }

    return NextResponse.json({ order, verified: order.payment?.status === "paid" });
  } catch (error) {
    console.error("GET /api/payments/tap/verify error:", error);
    return NextResponse.json(
      { error: error?.message || "Payment verification failed" },
      { status: 500 }
    );
  }
}
