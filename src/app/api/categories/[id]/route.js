import { NextResponse } from "next/server";
import { deleteCategory, updateCategory } from "@/lib/storeRepo";
import { requireAdmin } from "@/lib/adminAuth";

export async function PUT(request, context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { category, mode } = await updateCategory(id, body);
    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }
    return NextResponse.json({ category, storageMode: mode });
  } catch (error) {
    console.error("PUT /api/categories/[id] error:", error);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const result = await deleteCategory(id);
    if (result.blocked) {
      return NextResponse.json(
        {
          error: `Cannot delete category with ${result.productCount} product(s). Move or delete those products first.`,
        },
        { status: 409 }
      );
    }
    if (!result.deleted) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, storageMode: result.mode });
  } catch (error) {
    console.error("DELETE /api/categories/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete category" }, { status: 500 });
  }
}
