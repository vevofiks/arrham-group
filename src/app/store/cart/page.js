"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Wrench,
} from "lucide-react";
import { useStore } from "@/app/components/StoreProvider";
import FilmPreviewCard from "@/app/components/FilmPreviewCard";

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, clearCart, subtotalBhd, formatPrice, currency } =
    useStore();

  return (
    <main className="min-h-screen bg-black text-white pt-32 pb-24 px-5 md:px-12">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <Link
              href="/store"
              className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-[#2ec9a2] mb-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Continue Shopping
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">Your Films Cart</h1>
          </div>
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-rose-400 hover:text-rose-300 underline cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-zinc-950 p-16 text-center">
            <ShoppingBag className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Your cart is empty</h2>
            <p className="text-sm text-zinc-400 mb-6">
              Explore 3M automotive tint, PPF, and architectural finishes.
            </p>
            <Link
              href="/store"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2ec9a2] px-6 py-3 text-sm font-semibold text-black hover:bg-emerald-400"
            >
              Browse Films Store
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-white/10 bg-zinc-950 p-4"
                >
                  <div className="w-full sm:w-32 shrink-0 rounded-xl overflow-hidden">
                    <FilmPreviewCard
                      image={item.image}
                      name={item.name}
                      brand={item.brand || "3M"}
                      category={item.category}
                      accentTheme={item.accentTheme}
                      className="h-28"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={`/store/${item.slug}`}
                          className="text-base font-semibold hover:text-[#2ec9a2] transition"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeFromCart(item.key)}
                          className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">{item.variantLabel}</p>
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[11px] text-zinc-300">
                        {item.fulfillmentMode === "service" ? (
                          <>
                            <Wrench className="h-3 w-3 text-[#2ec9a2]" /> Installation Service
                          </>
                        ) : (
                          <>
                            <Package className="h-3 w-3 text-[#2ec9a2]" /> Shipped Product
                          </>
                        )}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-black px-1.5 py-1">
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="p-1 text-zinc-300 hover:text-white cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          className="p-1 text-zinc-300 hover:text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-base font-bold text-[#2ec9a2]">
                        {formatPrice(item.unitPriceBhd * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/10 bg-zinc-950 p-6 h-fit sticky top-32">
              <h2 className="text-lg font-bold mb-4">Order Summary ({currency})</h2>
              <div className="space-y-3 text-sm border-b border-white/10 pb-4 mb-4">
                <div className="flex justify-between text-zinc-300">
                  <span>Subtotal</span>
                  <span className="font-semibold text-white">{formatPrice(subtotalBhd)}</span>
                </div>
                <div className="flex justify-between text-zinc-400 text-xs">
                  <span>Shipping & GCC VAT</span>
                  <span>Calculated at checkout</span>
                </div>
              </div>
              <Link
                href="/store/checkout"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2ec9a2] px-5 py-3.5 text-sm font-semibold text-black hover:bg-emerald-400 transition"
              >
                Proceed to Guest Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="text-[11px] text-zinc-500 text-center mt-3">
                No login required • BenefitPay, mada, Apple Pay & Cards
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
