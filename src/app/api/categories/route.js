import { NextResponse } from "next/server";
import { createCategory, listCategories, listProducts } from "@/lib/storeRepo";
import { isAdminRequest, requireAdmin } from "@/lib/adminAuth";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const wantAll = searchParams.get("all") === "1";
    const includeInactive = wantAll ? await isAdminRequest(request) : false;

    const [{ categories, mode }, { products }] = await Promise.all([
      listCategories({ includeInactive }),
      listProducts({ includeInactive }),
    ]);

    const counts = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }

    const enriched = categories.map((c) => ({
      ...c,
      productCount: counts[c.name] || 0,
    }));

    return NextResponse.json({ categories: enriched, storageMode: mode });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    if (!body?.name || !String(body.name).trim()) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }
    const { category, existed, mode } = await createCategory(body);
    return NextResponse.json(
      { category, existed, storageMode: mode },
      { status: existed ? 200 : 201 }
    );
  } catch (error) {
    console.error("POST /api/categories error:", error);
    return NextResponse.json({ error: error.message || "Failed to create category" }, { status: 500 });
  }
}
