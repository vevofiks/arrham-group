import { NextResponse } from "next/server";
import { decrementOrderStockOnce, getOrderById, updateOrder } from "@/lib/storeRepo";
import { isTapConfigured, mapTapStatusToPaymentStatus } from "@/lib/tapPayments";

export async function POST(request) {
  if (isTapConfigured()) {
    return NextResponse.json(
      { error: "Sandbox simulator is disabled while Tap Payments API credentials are active" },
      { status: 403 }
    );
  }

  try {
    const { orderNumber, outcome, methodLabel } = await request.json();
    const { order } = await getOrderById(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.payment?.mode !== "demo") {
      return NextResponse.json({ error: "Order is not a sandbox payment" }, { status: 403 });
    }

    const allowedOutcomes = {
      success: "CAPTURED",
      failed: "DECLINED",
      pending: "INITIATED",
      cancelled: "CANCELLED",
    };
    const gatewayStatus = allowedOutcomes[outcome] || "INITIATED";
    const paymentStatus = mapTapStatusToPaymentStatus(gatewayStatus);
    const nextOrderStatus =
      paymentStatus === "paid"
        ? "confirmed"
        : paymentStatus === "cancelled"
        ? "cancelled"
        : "pending";

    let { order: updated } = await updateOrder(order._id, {
      $set: {
        "payment.gatewayStatus": gatewayStatus,
        "payment.status": paymentStatus,
        "payment.methodLabel": methodLabel || order.payment.methodLabel,
        "payment.paidAt": paymentStatus === "paid" ? new Date().toISOString() : null,
        "payment.rawSummary": {
          id: order.payment.chargeId,
          simulated: true,
          status: gatewayStatus,
          source: methodLabel || order.payment.methodLabel,
          completedAt: new Date().toISOString(),
        },
        orderStatus: nextOrderStatus,
      },
    });

    if (paymentStatus === "paid") {
      updated = await decrementOrderStockOnce(updated);
    }

    return NextResponse.json({
      order: updated,
      redirectUrl: `/store/orders?orderNumber=${encodeURIComponent(
        updated.orderNumber
      )}&tap_id=${encodeURIComponent(updated.payment.chargeId)}`,
    });
  } catch (error) {
    console.error("POST /api/payments/tap/sandbox-complete error:", error);
    return NextResponse.json({ error: "Failed to simulate payment" }, { status: 500 });
  }
}
