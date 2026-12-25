"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Search,
  Wrench,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { PAYMENT_STATUS_META, formatMoney } from "@/lib/storeConstants";

function OrderTrackerInner() {
  const params = useSearchParams();
  const initialOrderNumber = params.get("orderNumber") || "";
  const initialTapId = params.get("tap_id") || "";

  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialOrderNumber));
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!initialOrderNumber) return;
    const verify = async () => {
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({ orderNumber: initialOrderNumber });
        if (initialTapId) qs.set("tap_id", initialTapId);
        const res = await fetch(`/api/payments/tap/verify?${qs.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Order not found");
        setOrder(data.order);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    verify();
  }, [initialOrderNumber, initialTapId]);

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!orderNumber.trim() || !email.trim()) {
      toast.error("Enter both order number and email");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/orders/lookup?orderNumber=${encodeURIComponent(
          orderNumber.trim()
        )}&email=${encodeURIComponent(email.trim())}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No matching order found");
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!order) return;
    setRetrying(true);
    try {
      const res = await fetch("/api/payments/tap/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: order.orderNumber,
          email: order.customer?.email || email,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not restart payment");
      window.location.href = data.redirectUrl;
    } catch (err) {
      toast.error(err.message);
      setRetrying(false);
    }
  };

  const payMeta = PAYMENT_STATUS_META[order?.payment?.status] || PAYMENT_STATUS_META.pending;

  return (
    <main className="min-h-screen bg-black text-white pt-32 pb-24 px-5 md:px-12">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/store"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-[#2ec9a2] mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Films Store
        </Link>
        <h1 className="text-3xl font-bold mb-2">Order Status & Receipt</h1>
        <p className="text-sm text-zinc-400 mb-8">
          Track any guest order using your order number and email — no account login needed.
        </p>

        {/* Guest Lookup */}
        <form
          onSubmit={handleLookup}
          className="rounded-2xl border border-white/10 bg-zinc-950 p-5 mb-8 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <input
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order # (e.g. ARH-2026-XXXXXX)"
            className="rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email used at checkout"
            className="rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2ec9a2] px-4 py-2.5 text-sm font-semibold text-black hover:bg-emerald-400 transition cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Find Order
          </button>
        </form>

        {error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300 mb-6">
            {error}
          </div>
        )}

        {loading && !order && (
          <div className="py-16 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#2ec9a2]" />
          </div>
        )}

        {order && (
          <div className="rounded-3xl border border-white/10 bg-zinc-950 p-6 md:p-8 space-y-6">
            {/* Status header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div className="flex items-start gap-3">
                {order.payment?.status === "paid" ? (
                  <CheckCircle2 className="h-8 w-8 text-emerald-400 shrink-0" />
                ) : order.payment?.status === "failed" || order.payment?.status === "cancelled" ? (
                  <XCircle className="h-8 w-8 text-rose-400 shrink-0" />
                ) : (
                  <Clock className="h-8 w-8 text-amber-400 shrink-0" />
                )}
                <div>
                  <h2 className="text-xl font-bold">
                    {order.payment?.status === "paid"
                      ? "Payment Confirmed"
                      : order.payment?.status === "failed"
                      ? "Payment Declined"
                      : "Payment Pending"}
                  </h2>
                  <p className="text-sm text-zinc-400 font-mono mt-0.5">{order.orderNumber}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${payMeta.className}`}>
                  Payment: {payMeta.label}
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-200 capitalize">
                  Order: {String(order.orderStatus || "pending").replace("_", " ")}
                </span>
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="rounded-2xl border border-white/10 bg-black/50 p-4 space-y-1.5">
                <p className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Customer</p>
                <p className="font-semibold text-white">{order.customer?.name}</p>
                <p className="text-zinc-400">{order.customer?.email}</p>
                <p className="text-zinc-400">{order.customer?.phone}</p>
                {order.customer?.company && (
                  <p className="text-zinc-400">{order.customer.company}</p>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/50 p-4 space-y-1.5">
                <p className="text-xs uppercase tracking-wider text-zinc-500 mb-2">
                  Payment & Fulfillment
                </p>
                <p className="text-zinc-300">
                  Method: <span className="text-white font-medium">{order.payment?.methodLabel}</span>
                </p>
                <p className="text-zinc-400 text-xs font-mono">
                  Charge ID: {order.payment?.chargeId || "—"}
                </p>
                {order.payment?.rawSummary?.cardLast4 && (
                  <p className="text-zinc-400 text-xs font-mono">
                    Card: {order.payment.rawSummary.cardBrand || "Card"} ••••{" "}
                    {order.payment.rawSummary.cardLast4}
                  </p>
                )}
                {order.payment?.rawSummary?.gatewayRef && (
                  <p className="text-zinc-500 text-[11px] font-mono">
                    Ref: {order.payment.rawSummary.gatewayRef}
                  </p>
                )}
                {order.fulfillment?.hasPhysicalItems && (
                  <p className="text-zinc-300 text-xs flex items-center gap-1.5 pt-1">
                    <MapPin className="h-3.5 w-3.5 text-[#2ec9a2]" />
                    {order.fulfillment.addressLine}, {order.fulfillment.city} ({order.fulfillment.country})
                  </p>
                )}
                {order.fulfillment?.hasServiceItems && (
                  <p className="text-zinc-300 text-xs flex items-center gap-1.5 pt-1">
                    <Wrench className="h-3.5 w-3.5 text-[#2ec9a2]" />
                    {order.fulfillment.branchName}
                    {order.fulfillment.preferredDate ? ` • ${order.fulfillment.preferredDate}` : ""}
                  </p>
                )}
              </div>
            </div>

            {/* Line Items */}
            <div>
              <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-3">Items</h3>
              <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/40">
                {(order.items || []).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-4 p-4 text-sm">
                    <div>
                      <p className="font-semibold text-white">{item.name}</p>
                      <p className="text-xs text-zinc-400">
                        {item.variantLabel} • {item.fulfillmentMode === "service" ? "Installation" : "Product"} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-white shrink-0">
                      {formatMoney(item.lineTotalCharged, order.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-t border-white/10 pt-5">
              <div className="text-xs text-zinc-500">
                {order.payment?.mode === "demo"
                  ? "Simulated Tap GCC Sandbox Transaction"
                  : "Verified via Tap Payments GCC"}
              </div>
              <div className="w-full sm:w-64 space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span>{formatMoney(order.pricing.subtotal, order.currency)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Shipping</span>
                  <span>{formatMoney(order.pricing.shipping, order.currency)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>VAT ({Math.round((order.pricing.vatRate || 0) * 100)}%)</span>
                  <span>{formatMoney(order.pricing.vat, order.currency)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-[#2ec9a2] pt-2 border-t border-white/10">
                  <span>Total</span>
                  <span>{formatMoney(order.pricing.total, order.currency)}</span>
                </div>
              </div>
            </div>

            {["pending", "failed", "cancelled"].includes(order.payment?.status) && (
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  onClick={handleRetryPayment}
                  disabled={retrying}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2ec9a2] px-5 py-2.5 text-sm font-semibold text-black hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
                >
                  {retrying && <Loader2 className="h-4 w-4 animate-spin" />}
                  {order.payment?.status === "pending" ? "Complete Payment Now" : "Retry Payment with Tap"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black text-white flex items-center justify-center pt-28">
          <Loader2 className="h-8 w-8 animate-spin text-[#2ec9a2]" />
        </div>
      }
    >
      <OrderTrackerInner />
    </Suspense>
  );
}
