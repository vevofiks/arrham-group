import { NextResponse } from "next/server";
import { createProduct, listProducts } from "@/lib/storeRepo";
import { isAdminRequest, requireAdmin } from "@/lib/adminAuth";
import { getTapMode } from "@/lib/tapPayments";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "All";
    const type = searchParams.get("type") || "all";
    const q = searchParams.get("q") || "";
    const featured = searchParams.get("featured");
    const wantAll = searchParams.get("all") === "1";

    const includeInactive = wantAll ? await isAdminRequest(request) : false;
    const { mode, products } = await listProducts({
      category,
      type,
      q,
      featured,
      includeInactive,
    });

    return NextResponse.json({
      products,
      storageMode: mode,
      paymentMode: getTapMode(),
    });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    if (!body?.name || !String(body.name).trim()) {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 });
    }
    if (!body?.category || !String(body.category).trim()) {
      return NextResponse.json({ error: "Product category is required" }, { status: 400 });
    }
    if (body.basePriceBhd === undefined || Number(body.basePriceBhd) < 0) {
      return NextResponse.json({ error: "Valid base price (BHD) is required" }, { status: 400 });
    }
    const { mode, product } = await createProduct(body);
    return NextResponse.json({ product, storageMode: mode }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json({ error: error.message || "Failed to create product" }, { status: 500 });
  }
}
