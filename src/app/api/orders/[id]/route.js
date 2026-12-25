import { NextResponse } from "next/server";
import {
  decrementOrderStockOnce,
  deleteOrder,
  getOrderById,
  updateOrder,
} from "@/lib/storeRepo";
import { requireAdmin } from "@/lib/adminAuth";
import { ORDER_STATUS_OPTIONS } from "@/lib/storeConstants";

export async function GET(request, context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const { order } = await getOrderById(id);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order });
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const patch = {};

    if (body.orderStatus && ORDER_STATUS_OPTIONS.includes(body.orderStatus)) {
      patch.orderStatus = body.orderStatus;
    }
    if (body.adminNotes !== undefined) {
      patch.adminNotes = String(body.adminNotes);
    }
    if (
      body.paymentStatus &&
      ["pending", "paid", "failed", "cancelled", "refunded"].includes(body.paymentStatus)
    ) {
      patch["payment.status"] = body.paymentStatus;
      if (body.paymentStatus === "paid") patch["payment.paidAt"] = new Date().toISOString();
    }

    let { order } = await updateOrder(id, { $set: patch });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    if (order.payment?.status === "paid") {
      order = await decrementOrderStockOnce(order);
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const { deleted } = await deleteOrder(id);
    if (!deleted) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
