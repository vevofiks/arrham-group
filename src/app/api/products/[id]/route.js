import { NextResponse } from "next/server";
import { deleteProduct, getProductByIdOrSlug, updateProduct } from "@/lib/storeRepo";
import { requireAdmin } from "@/lib/adminAuth";
import { getTapMode } from "@/lib/tapPayments";

export async function GET(request, context) {
  try {
    const { id } = await context.params;
    const { mode, product } = await getProductByIdOrSlug(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({
      product,
      storageMode: mode,
      paymentMode: getTapMode(),
    });
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}

export async function PUT(request, context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { mode, product } = await updateProduct(id, body);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product, storageMode: mode });
  } catch (error) {
    console.error("PUT /api/products/[id] error:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const { mode, deleted } = await deleteProduct(id);
    if (!deleted) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, storageMode: mode });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
