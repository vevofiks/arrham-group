import { NextResponse } from "next/server";
import { getOrderByNumberAndEmail, updateOrder } from "@/lib/storeRepo";
import { TAP_PAYMENT_METHODS, getCountryMeta } from "@/lib/storeConstants";
import { createTapCharge } from "@/lib/tapPayments";

export async function POST(request) {
  try {
    const { orderNumber, email, paymentMethodId } = await request.json();
    if (!orderNumber || !email) {
      return NextResponse.json(
        { error: "Order number and email are required" },
        { status: 400 }
      );
    }

    const { order } = await getOrderByNumberAndEmail(orderNumber, email);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.payment?.status === "paid") {
      return NextResponse.json({ error: "This order is already paid" }, { status: 400 });
    }

    const methodObj =
      TAP_PAYMENT_METHODS.find((m) => m.id === (paymentMethodId || order.payment?.methodId)) ||
      TAP_PAYMENT_METHODS[0];
    const countryMeta = getCountryMeta(order.fulfillment?.country || "BH");

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      request.headers.get("origin") ||
      new URL(request.url).origin;

    const orderForCharge = {
      ...order,
      payment: {
        ...order.payment,
        methodId: methodObj.id,
        methodLabel: methodObj.name,
      },
    };

    const charge = await createTapCharge({
      order: orderForCharge,
      appUrl: origin,
      countryPhoneCode: countryMeta.phoneCode,
    });

    const { order: updated } = await updateOrder(order._id, {
      $set: {
        "payment.mode": charge.mode,
        "payment.methodId": methodObj.id,
        "payment.methodLabel": methodObj.name,
        "payment.chargeId": charge.chargeId,
        "payment.status": "pending",
        "payment.gatewayStatus": charge.gatewayStatus,
        "payment.redirectUrl": charge.redirectUrl,
        "payment.rawSummary": charge.rawSummary,
        orderStatus: order.orderStatus === "cancelled" ? "pending" : order.orderStatus,
      },
    });

    return NextResponse.json({
      order: updated,
      redirectUrl: charge.redirectUrl,
      paymentMode: charge.mode,
    });
  } catch (error) {
    console.error("POST /api/payments/tap/retry error:", error);
    return NextResponse.json(
      { error: error?.message || "Could not retry payment" },
      { status: 500 }
    );
  }
}
