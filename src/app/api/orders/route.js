import { NextResponse } from "next/server";
import { listOrders } from "@/lib/storeRepo";
import { requireAdmin } from "@/lib/adminAuth";
import { getTapMode } from "@/lib/tapPayments";

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const paymentStatus = searchParams.get("paymentStatus") || "all";
    const orderStatus = searchParams.get("orderStatus") || "all";
    const q = searchParams.get("q") || "";

    const { mode, orders } = await listOrders({ paymentStatus, orderStatus, q });
    const allRes =
      paymentStatus === "all" && orderStatus === "all" && !q
        ? { orders }
        : await listOrders();

    const paidOrders = allRes.orders.filter((o) => o.payment?.status === "paid");
    const stats = {
      totalOrders: allRes.orders.length,
      paidOrders: paidOrders.length,
      pendingOrders: allRes.orders.filter((o) => o.payment?.status === "pending").length,
      failedOrders: allRes.orders.filter(
        (o) => o.payment?.status === "failed" || o.payment?.status === "cancelled"
      ).length,
      completedOrders: allRes.orders.filter((o) => o.orderStatus === "completed").length,
      revenueBhd: Number(
        paidOrders.reduce((sum, o) => sum + Number(o.pricing?.totalBhd || 0), 0).toFixed(3)
      ),
    };

    return NextResponse.json({
      orders,
      stats,
      storageMode: mode,
      paymentMode: getTapMode(),
    });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
