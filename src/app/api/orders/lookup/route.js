import { NextResponse } from "next/server";
import { getOrderByNumberAndEmail } from "@/lib/storeRepo";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get("orderNumber") || "";
    const email = searchParams.get("email") || "";

    if (!orderNumber.trim()) {
      return NextResponse.json({ error: "Order number is required" }, { status: 400 });
    }
    if (!email.trim()) {
      return NextResponse.json({ error: "Email is required to look up an order" }, { status: 400 });
    }

    const { order, mode } = await getOrderByNumberAndEmail(orderNumber, email);
    if (!order) {
      return NextResponse.json({ error: "No matching order found" }, { status: 404 });
    }

    return NextResponse.json({ order, storageMode: mode });
  } catch (error) {
    console.error("GET /api/orders/lookup error:", error);
    return NextResponse.json({ error: "Failed to look up order" }, { status: 500 });
  }
}
