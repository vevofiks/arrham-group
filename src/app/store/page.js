"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingCart,
  ShieldCheck,
  Sparkles,
  Wrench,
  Package,
  ArrowRight,
  CreditCard,
  Loader2,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import { CURRENCIES } from "@/lib/storeConstants";
import { useStore } from "@/app/components/StoreProvider";
import FilmPreviewCard from "@/app/components/FilmPreviewCard";

export default function StorePage() {
  const { currency, setCurrency, addToCart, cartCount, formatPrice } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [meta, setMeta] = useState({ storageMode: "local", paymentMode: "demo" });

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { categories: [] }))
      .then((data) => {
        const names = (data.categories || []).map((c) => c.name).filter(Boolean);
        setCategories(names);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== "All") params.set("category", category);
        if (typeFilter !== "all") params.set("type", typeFilter);
        if (search.trim()) params.set("q", search.trim());
        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load films");
        const data = await res.json();
        setProducts(data.products || []);
        setMeta({
          storageMode: data.storageMode || "demo",
          paymentMode: data.paymentMode || "demo",
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          toast.error("Could not load store catalog");
        }
      } finally {
        setLoading(false);
      }
    };
    const t = setTimeout(load, 150);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [category, typeFilter, search]);

  const handleQuickAdd = (product) => {
    const firstVariant = product.variants?.[0] || null;
    const unitPriceBhd =
      Number(product.basePriceBhd) + Number(firstVariant?.priceDeltaBhd || 0);
    const fulfillmentMode = product.productType === "service" ? "service" : "product";

    addToCart({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      brand: product.brand,
      variantLabel: firstVariant?.label || "Standard",
      sku: firstVariant?.sku || product.sku || "",
      fulfillmentMode,
      unitPriceBhd,
      quantity: 1,
      image: product.images?.[0] || "",
      accentTheme: product.accentTheme || "emerald",
    });
    toast.success(`Added ${product.name} to cart`);
  };

  return (
    <main className="min-h-screen bg-black text-white pt-32 pb-24 px-5 md:px-12">
      <div className="max-w-7xl mx-auto">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-black to-emerald-950/40 p-8 md:p-12 mb-10">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2ec9a2]/15 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2ec9a2]/30 bg-[#2ec9a2]/10 px-3 py-1 text-xs font-medium text-[#2ec9a2] mb-4">
                <Sparkles className="h-3.5 w-3.5" />
                Authorized 3M Films & GCC Store
              </div>
              <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
                Films Store{" "}
                <span className="text-[#2ec9a2]">Automotive & Architectural</span>
              </h1>
              <p className="text-zinc-300 text-sm md:text-base leading-relaxed">
                Order genuine 3M window tint rolls, PPF, DI-NOC architectural finishes, or book
                certified installation in Bahrain (Sitrah) and Saudi Arabia (Al Khobar).
                No customer login required — fast GCC guest checkout with{" "}
                <span className="text-white font-medium">
                  BenefitPay, mada, Apple Pay & cards
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Currency selector */}
              <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900/90 px-3 py-2">
                <span className="text-xs text-zinc-400">Currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-transparent text-sm font-semibold text-white outline-none cursor-pointer"
                >
                  {Object.keys(CURRENCIES).map((code) => (
                    <option key={code} value={code} className="bg-zinc-900 text-white">
                      {code}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                href="/store/orders"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition"
              >
                <ClipboardList className="h-4 w-4 text-[#2ec9a2]" />
                Track Order
              </Link>

              <Link
                href="/store/cart"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2ec9a2] px-4 py-2.5 text-sm font-semibold text-black hover:bg-emerald-400 transition"
              >
                <ShoppingCart className="h-4 w-4" />
                Cart ({cartCount})
              </Link>
            </div>
          </div>

          {/* GCC Payment trust bar */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-zinc-300 font-medium mr-1">
                <CreditCard className="h-3.5 w-3.5 text-[#2ec9a2]" />
                Powered by Tap GCC:
              </span>
              {["BenefitPay (BH)", "mada (KSA)", "Apple Pay", "Visa / Mastercard", "Tabby BNPL"].map(
                (badge) => (
                  <span
                    key={badge}
                    className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-200"
                  >
                    {badge}
                  </span>
                )
              )}
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#2ec9a2]" />
              <span>
                {meta.paymentMode === "live"
                  ? "Tap Payments Live"
                  : meta.paymentMode === "test"
                  ? "Tap Payments Test Mode"
                  : "Tap Sandbox Mode"}
              </span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Crystalline, Ceramic IR, PPF, DI-NOC..."
              className="w-full rounded-xl border border-white/15 bg-zinc-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#2ec9a2] outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: "All Items", icon: Sparkles },
              { id: "product", label: "Rolls & Products", icon: Package },
              { id: "service", label: "Installation Service", icon: Wrench },
            ].map((item) => {
              const Icon = item.icon;
              const active = typeFilter === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTypeFilter(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium border transition cursor-pointer ${
                    active
                      ? "bg-[#2ec9a2] text-black border-[#2ec9a2]"
                      : "bg-zinc-950 text-zinc-300 border-white/10 hover:border-white/25"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category pills */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8">
            {["All", ...categories].map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium border transition cursor-pointer ${
                    active
                      ? "bg-white text-black border-white"
                      : "bg-zinc-900/70 text-zinc-300 border-white/10 hover:border-[#2ec9a2]/50"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-zinc-400">
            <Loader2 className="h-8 w-8 animate-spin text-[#2ec9a2] mb-3" />
            <p className="text-sm">Loading films catalog...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-950 py-20 px-6 text-center">
            <p className="text-lg font-semibold text-white mb-2">
              {category === "All" && typeFilter === "all" && !search.trim()
                ? "No products have been added yet"
                : "No films match your filter"}
            </p>
            <p className="text-sm text-zinc-400 mb-5">
              {category === "All" && typeFilter === "all" && !search.trim()
                ? "Products added from the Admin Panel under each category will appear here."
                : "Try clearing your search or selecting another category."}
            </p>
            {(category !== "All" || typeFilter !== "all" || search.trim()) && (
              <button
                onClick={() => {
                  setCategory("All");
                  setTypeFilter("all");
                  setSearch("");
                }}
                className="rounded-xl bg-[#2ec9a2] px-4 py-2 text-sm font-semibold text-black hover:bg-emerald-400 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => {
              const typeBadge =
                product.productType === "service"
                  ? "Service Booking"
                  : product.productType === "product"
                  ? "Shipped Product"
                  : "Product + Install";

              return (
                <div
                  key={product._id}
                  className="group flex flex-col rounded-2xl border border-white/10 bg-zinc-950 overflow-hidden hover:border-[#2ec9a2]/50 transition-all duration-300"
                >
                  <Link href={`/store/${product.slug}`} className="block relative">
                    <FilmPreviewCard
                      image={product.images?.[0]}
                      name={product.name}
                      brand={product.brand}
                      category={product.category}
                      vlt={product.specs?.vlt}
                      heatRejection={product.specs?.heatRejection}
                      accentTheme={product.accentTheme}
                      className="h-48"
                    />
                    {product.featured && (
                      <span className="absolute top-3 right-3 rounded-full bg-[#2ec9a2] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
                        Popular
                      </span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-medium text-[#2ec9a2] truncate">
                        {product.category}
                      </span>
                      <span className="shrink-0 rounded bg-white/5 px-2 py-0.5 text-[10px] text-zinc-400 border border-white/10">
                        {typeBadge}
                      </span>
                    </div>

                    <Link href={`/store/${product.slug}`}>
                      <h2 className="text-base font-semibold text-white group-hover:text-[#2ec9a2] transition line-clamp-2 mb-2">
                        {product.name}
                      </h2>
                    </Link>

                    <p className="text-xs text-zinc-400 line-clamp-2 mb-4 flex-1">
                      {product.shortDescription}
                    </p>

                    <div className="pt-4 border-t border-white/10 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Starting from
                        </p>
                        <p className="text-lg font-bold text-white">
                          {formatPrice(product.basePriceBhd)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleQuickAdd(product)}
                          title="Quick Add to Cart"
                          className="rounded-xl bg-[#2ec9a2] p-2.5 text-black hover:bg-emerald-400 transition cursor-pointer"
                        >
                          <ShoppingCart className="h-4 w-4" />
                        </button>
                        <Link
                          href={`/store/${product.slug}`}
                          className="rounded-xl border border-white/15 bg-white/5 p-2.5 text-white hover:bg-white/10 transition"
                          title="View Details"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
