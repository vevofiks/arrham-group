"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Loader2,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Wrench,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/app/components/StoreProvider";
import FilmPreviewCard from "@/app/components/FilmPreviewCard";

export default function ProductDetailPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { addToCart, formatPrice, currency } = useStore();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [fulfillmentMode, setFulfillmentMode] = useState("product");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Not found");
        const data = await res.json();
        setProduct(data.product);
        if (data.product?.productType === "service") {
          setFulfillmentMode("service");
        } else {
          setFulfillmentMode("product");
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    if (slug) load();
  }, [slug]);

  if (loading) {
    return (
      <main className="min-h-screen bg-black text-white pt-36 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#2ec9a2]" />
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-black text-white pt-36 px-6 text-center">
        <h1 className="text-2xl font-bold mb-3">Film product not found</h1>
        <Link
          href="/store"
          className="inline-flex items-center gap-2 rounded-xl bg-[#2ec9a2] px-5 py-2.5 text-sm font-semibold text-black"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Films Store
        </Link>
      </main>
    );
  }

  const variants = product.variants?.length
    ? product.variants
    : [{ label: "Standard", sku: product.sku || "", priceDeltaBhd: 0, stock: product.stock || 0 }];
  const selectedVariant = variants[selectedVariantIdx] || variants[0];
  const unitPriceBhd = Math.max(
    0,
    Number(product.basePriceBhd) + Number(selectedVariant?.priceDeltaBhd || 0)
  );
  const activeStock =
    selectedVariant?.stock !== undefined ? selectedVariant.stock : product.stock;

  const pushToCart = () => {
    addToCart({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      brand: product.brand,
      variantLabel: selectedVariant?.label || "Standard",
      sku: selectedVariant?.sku || product.sku || "",
      fulfillmentMode,
      unitPriceBhd,
      quantity,
      image: product.images?.[0] || "",
      accentTheme: product.accentTheme || "emerald",
    });
  };

  const handleAdd = () => {
    pushToCart();
    toast.success("Added to cart");
  };

  const handleBuyNow = () => {
    pushToCart();
    router.push("/store/checkout");
  };

  const specRows = [
    { label: "Visible Light (VLT)", value: product.specs?.vlt },
    { label: "Heat / IR Rejection", value: product.specs?.heatRejection },
    { label: "UV Block", value: product.specs?.uvBlock },
    { label: "Warranty", value: product.specs?.warranty },
    { label: "Origin / Grade", value: product.specs?.origin },
    { label: "SKU", value: selectedVariant?.sku || product.sku },
  ].filter((row) => row.value);

  return (
    <main className="min-h-screen bg-black text-white pt-32 pb-24 px-5 md:px-12">
      <div className="max-w-6xl mx-auto">
        <Link
          href="/store"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-[#2ec9a2] mb-6 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Films Store
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Left — Preview */}
          <div className="space-y-4">
            <div className="rounded-3xl overflow-hidden border border-white/10">
              <FilmPreviewCard
                image={product.images?.[0]}
                name={product.name}
                brand={product.brand}
                category={product.category}
                vlt={product.specs?.vlt}
                heatRejection={product.specs?.heatRejection}
                accentTheme={product.accentTheme}
                className="h-80 md:h-[420px]"
              />
            </div>

            {product.images?.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((img, i) => (
                  <div
                    key={i}
                    className="h-20 rounded-xl overflow-hidden border border-white/10 bg-zinc-900"
                  >
                    <img src={img} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            )}

            {/* Technical specs */}
            {specRows.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-4">
                  Technical Specifications
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {specRows.map((row) => (
                    <div
                      key={row.label}
                      className="rounded-xl bg-white/[0.03] border border-white/5 p-3"
                    >
                      <p className="text-[11px] text-zinc-500">{row.label}</p>
                      <p className="text-sm font-semibold text-white mt-0.5">{row.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right — Purchase Panel */}
          <div className="flex flex-col">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#2ec9a2]/30 bg-[#2ec9a2]/10 px-3 py-1 text-xs font-medium text-[#2ec9a2] mb-3">
              {product.category}
            </span>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-3">
              {product.name}
            </h1>
            <p className="text-zinc-300 text-sm md:text-base leading-relaxed mb-6">
              {product.description || product.shortDescription}
            </p>

            {/* Price */}
            <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5 mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Unit Price ({currency})</p>
                <p className="text-3xl font-bold text-white mt-1">{formatPrice(unitPriceBhd)}</p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-400">
                  <Check className="h-3.5 w-3.5" />
                  {activeStock > 0 ? `${activeStock} available` : "Made to order"}
                </span>
              </div>
            </div>

            {/* Fulfillment mode toggle when product supports both */}
            {product.productType === "both" && (
              <div className="mb-6">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Choose Fulfillment
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillmentMode("product")}
                    className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      fulfillmentMode === "product"
                        ? "border-[#2ec9a2] bg-[#2ec9a2]/10 text-white"
                        : "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25"
                    }`}
                  >
                    <Package className="h-4 w-4 text-[#2ec9a2]" />
                    <div>
                      <p className="text-sm font-semibold">Ship Film / Roll</p>
                      <p className="text-[11px] opacity-75">GCC courier delivery</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentMode("service")}
                    className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      fulfillmentMode === "service"
                        ? "border-[#2ec9a2] bg-[#2ec9a2]/10 text-white"
                        : "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25"
                    }`}
                  >
                    <Wrench className="h-4 w-4 text-[#2ec9a2]" />
                    <div>
                      <p className="text-sm font-semibold">Book Installation</p>
                      <p className="text-[11px] opacity-75">Bahrain or Al Khobar</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Variants */}
            <div className="mb-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Select Shade / Package / Size
              </label>
              <div className="space-y-2.5">
                {variants.map((variant, idx) => {
                  const vPrice = Math.max(
                    0,
                    Number(product.basePriceBhd) + Number(variant.priceDeltaBhd || 0)
                  );
                  const active = idx === selectedVariantIdx;
                  return (
                    <button
                      key={variant.label + idx}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition cursor-pointer ${
                        active
                          ? "border-[#2ec9a2] bg-[#2ec9a2]/10 text-white"
                          : "border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold">{variant.label}</p>
                        {variant.sku && (
                          <p className="text-[11px] text-zinc-500 font-mono">SKU: {variant.sku}</p>
                        )}
                      </div>
                      <span className="text-sm font-bold text-[#2ec9a2] shrink-0">
                        {formatPrice(vPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
              <div className="flex items-center justify-between rounded-xl border border-white/15 bg-zinc-950 px-2 py-1.5 sm:w-36">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-base font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  className="p-2 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#2ec9a2] bg-transparent px-5 py-3.5 text-sm font-semibold text-[#2ec9a2] hover:bg-[#2ec9a2]/10 transition cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2ec9a2] px-5 py-3.5 text-sm font-semibold text-black hover:bg-emerald-400 transition cursor-pointer"
              >
                <Zap className="h-4 w-4" />
                Guest Checkout
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 flex items-start gap-3 text-xs text-zinc-400">
              <ShieldCheck className="h-5 w-5 text-[#2ec9a2] shrink-0 mt-0.5" />
              <p>
                No account or login needed. Pay securely via{" "}
                <span className="text-white font-medium">
                  BenefitPay, mada, Apple Pay, Visa/Mastercard, or Tabby
                </span>{" "}
                through Tap Payments GCC gateway. Official Arrham warranty certificate included.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
