"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import {
  ARRHAM_BRANCHES,
  CURRENCIES,
  GCC_COUNTRIES,
  TAP_PAYMENT_METHODS,
  convertFromBhd,
  formatMoney,
  getCountryMeta,
} from "@/lib/storeConstants";
import { useStore } from "@/app/components/StoreProvider";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, currency, setCurrency, subtotalBhd, clearCart } = useStore();

  const [customer, setCustomer] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
  });
  const [fulfillment, setFulfillment] = useState({
    country: "BH",
    city: "",
    addressLine: "",
    postalCode: "",
    branchId: ARRHAM_BRANCHES[0].id,
    vehicleDetails: "",
    preferredDate: "",
    notes: "",
  });
  const [paymentMethodId, setPaymentMethodId] = useState("src_all");
  const [tapConfig, setTapConfig] = useState({
    mode: "demo",
    methods: TAP_PAYMENT_METHODS,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/payments/tap/config?country=${encodeURIComponent(fulfillment.country)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const methods = Array.isArray(data.methods) && data.methods.length > 0
          ? data.methods
          : TAP_PAYMENT_METHODS;
        setTapConfig({ mode: data.mode || "demo", methods });
        if (!methods.some((m) => m.id === paymentMethodId)) {
          setPaymentMethodId(methods[0].id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fulfillment.country]);

  const hasPhysicalItems = useMemo(
    () => cart.some((item) => item.fulfillmentMode !== "service"),
    [cart]
  );
  const hasServiceItems = useMemo(
    () => cart.some((item) => item.fulfillmentMode === "service"),
    [cart]
  );

  const countryMeta = getCountryMeta(fulfillment.country);
  const shippingBhd = hasPhysicalItems ? countryMeta.shippingFeeBhd : 0;
  const vatBhd = Number(((subtotalBhd + shippingBhd) * countryMeta.vatRate).toFixed(3));
  const totalBhd = Number((subtotalBhd + shippingBhd + vatBhd).toFixed(3));

  const subtotal = convertFromBhd(subtotalBhd, currency);
  const shipping = convertFromBhd(shippingBhd, currency);
  const vat = convertFromBhd(vatBhd, currency);
  const total = Number((subtotal + shipping + vat).toFixed(CURRENCIES[currency].decimals));

  const handleCountryChange = (code) => {
    setFulfillment((prev) => ({ ...prev, country: code }));
    const meta = getCountryMeta(code);
    if (CURRENCIES[meta.currency]) setCurrency(meta.currency);
    if (code === "SA") {
      setFulfillment((prev) => ({ ...prev, country: code, branchId: "ksa-khobar" }));
    } else if (code === "BH") {
      setFulfillment((prev) => ({ ...prev, country: code, branchId: "bahrain-sitrah" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    if (!customer.name.trim() || !customer.email.trim() || !customer.phone.trim()) {
      toast.error("Please fill in your name, email, and phone number");
      return;
    }
    if (hasPhysicalItems && (!fulfillment.city.trim() || !fulfillment.addressLine.trim())) {
      toast.error("Please enter your shipping city and delivery address");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/payments/tap/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.productId,
            slug: item.slug,
            name: item.name,
            variantLabel: item.variantLabel,
            sku: item.sku,
            fulfillmentMode: item.fulfillmentMode,
            quantity: item.quantity,
          })),
          customer,
          fulfillment,
          currency,
          paymentMethodId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not start payment");
      }

      clearCart();
      toast.success(`Order ${data.order.orderNumber} created`);

      if (data.redirectUrl?.startsWith("http")) {
        window.location.href = data.redirectUrl;
      } else {
        router.push(data.redirectUrl || `/store/orders?orderNumber=${data.order.orderNumber}`);
      }
    } catch (err) {
      toast.error(err.message || "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-black text-white pt-36 pb-24 px-6 text-center">
        <h1 className="text-2xl font-bold mb-3">Your cart is empty</h1>
        <p className="text-sm text-zinc-400 mb-6">Add films or installation packages first.</p>
        <Link
          href="/store"
          className="inline-flex items-center gap-2 rounded-xl bg-[#2ec9a2] px-6 py-3 text-sm font-semibold text-black"
        >
          Browse Films Store
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white pt-32 pb-24 px-5 md:px-12">
      <div className="max-w-6xl mx-auto">
        <Link
          href="/store/cart"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-[#2ec9a2] mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Cart
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Guest Checkout</h1>
            <p className="text-sm text-zinc-400 mt-1">
              No account or login required — enter your details and pay via Tap GCC.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
            <Lock className="h-3.5 w-3.5" />
            256-bit Secure Payment
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Details */}
            <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6">
              <h2 className="text-lg font-semibold mb-4">1. Contact Details (Guest)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={customer.name}
                    onChange={(e) => setCustomer((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ahmed Al Khalifa"
                    className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Email (for receipt) *</label>
                  <input
                    required
                    type="email"
                    value={customer.email}
                    onChange={(e) => setCustomer((p) => ({ ...p, email: e.target.value }))}
                    placeholder="ahmed@example.com"
                    className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Phone / WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    value={customer.phone}
                    onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
                    placeholder={`${countryMeta.phoneCode} 3300 0000`}
                    className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Company (Optional)</label>
                  <input
                    type="text"
                    value={customer.company}
                    onChange={(e) => setCustomer((p) => ({ ...p, company: e.target.value }))}
                    placeholder="For commercial / fleet invoices"
                    className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                  />
                </div>
              </div>
            </section>

            {/* GCC Country + Shipping */}
            <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#2ec9a2]" />
                  2. GCC Location & Fulfillment
                </h2>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="rounded-lg border border-white/15 bg-black px-2.5 py-1.5 text-xs font-semibold text-white outline-none"
                >
                  {Object.keys(CURRENCIES).map((code) => (
                    <option key={code} value={code}>
                      Charge in {code}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">GCC Country *</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {GCC_COUNTRIES.map((c) => {
                    const active = fulfillment.country === c.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleCountryChange(c.code)}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs transition cursor-pointer ${
                          active
                            ? "border-[#2ec9a2] bg-[#2ec9a2]/10 text-white"
                            : "border-white/10 bg-black text-zinc-400 hover:border-white/25"
                        }`}
                      >
                        <p className="font-semibold text-sm">{c.name}</p>
                        <p className="text-[10px] opacity-75">
                          {c.currency} • VAT {Math.round(c.vatRate * 100)}%
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {hasPhysicalItems && (
                <div className="rounded-xl border border-white/10 bg-black/50 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#2ec9a2] flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5" /> Shipping Address (for physical film rolls/kits)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      type="text"
                      value={fulfillment.city}
                      onChange={(e) => setFulfillment((p) => ({ ...p, city: e.target.value }))}
                      placeholder="City (e.g. Manama / Al Khobar) *"
                      className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                    />
                    <input
                      type="text"
                      value={fulfillment.postalCode}
                      onChange={(e) =>
                        setFulfillment((p) => ({ ...p, postalCode: e.target.value }))
                      }
                      placeholder="Postal / Block Code"
                      className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                    />
                  </div>
                  <input
                    required
                    type="text"
                    value={fulfillment.addressLine}
                    onChange={(e) =>
                      setFulfillment((p) => ({ ...p, addressLine: e.target.value }))
                    }
                    placeholder="Street, building, unit / warehouse *"
                    className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                  />
                </div>
              )}

              {hasServiceItems && (
                <div className="rounded-xl border border-white/10 bg-black/50 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#2ec9a2] flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5" /> Installation Service Booking
                  </p>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Preferred Arrham Branch *
                    </label>
                    <select
                      value={fulfillment.branchId}
                      onChange={(e) =>
                        setFulfillment((p) => ({ ...p, branchId: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                    >
                      {ARRHAM_BRANCHES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={fulfillment.vehicleDetails}
                      onChange={(e) =>
                        setFulfillment((p) => ({ ...p, vehicleDetails: e.target.value }))
                      }
                      placeholder="Vehicle / Project (e.g. Toyota Land Cruiser 2025)"
                      className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                    />
                    <input
                      type="date"
                      value={fulfillment.preferredDate}
                      onChange={(e) =>
                        setFulfillment((p) => ({ ...p, preferredDate: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">
                  Order Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={fulfillment.notes}
                  onChange={(e) => setFulfillment((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Tint shade request, gate access, delivery instructions..."
                  className="w-full rounded-xl border border-white/15 bg-black px-3.5 py-2.5 text-sm text-white focus:border-[#2ec9a2] outline-none"
                />
              </div>
            </section>

            {/* Tap Payment Method */}
            <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#2ec9a2]" />
                  3. GCC Payment Method (Tap Payments)
                </h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    tapConfig.mode === "live"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : tapConfig.mode === "test"
                      ? "border-blue-500/40 bg-blue-500/15 text-blue-300"
                      : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {tapConfig.mode === "live"
                    ? "Tap Live"
                    : tapConfig.mode === "test"
                    ? "Tap Test Keys Active"
                    : "Local Simulator"}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mb-4">
                {tapConfig.mode === "demo"
                  ? "Add TAP_SECRET_KEY in .env to redirect straight to Tap Payments. Currently using the built-in GCC simulator."
                  : `Showing Tap GCC payment rails enabled for ${countryMeta.name}.`}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tapConfig.methods.map((method) => {
                  const active = paymentMethodId === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethodId(method.id)}
                      className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                        active
                          ? "border-[#2ec9a2] bg-[#2ec9a2]/10"
                          : "border-white/10 bg-black hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-white">{method.name}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#2ec9a2]">
                          {method.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400">{method.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Summary */}
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-6 h-fit sticky top-32">
            <h2 className="text-lg font-bold mb-4">Order Summary</h2>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1 mb-4 border-b border-white/10 pb-4">
              {cart.map((item) => (
                <div key={item.key} className="flex justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-white line-clamp-1">{item.name}</p>
                    <p className="text-zinc-500">
                      {item.variantLabel} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold text-zinc-200 shrink-0">
                    {formatMoney(
                      convertFromBhd(item.unitPriceBhd * item.quantity, currency),
                      currency
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 text-sm border-b border-white/10 pb-4 mb-4">
              <div className="flex justify-between text-zinc-300">
                <span>Subtotal</span>
                <span>{formatMoney(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>{hasPhysicalItems ? `GCC Shipping (${countryMeta.name})` : "Installation Service"}</span>
                <span>{hasPhysicalItems ? formatMoney(shipping, currency) : "Free"}</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>VAT ({Math.round(countryMeta.vatRate * 100)}%)</span>
                <span>{formatMoney(vat, currency)}</span>
              </div>
            </div>

            <div className="flex justify-between items-baseline mb-6">
              <span className="text-base font-semibold">Total</span>
              <span className="text-2xl font-bold text-[#2ec9a2]">
                {formatMoney(total, currency)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2ec9a2] px-5 py-3.5 text-sm font-bold text-black hover:bg-emerald-400 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Initializing Tap Payment...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Pay {formatMoney(total, currency)}
                </>
              )}
            </button>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2ec9a2]" />
              Server-verified totals • Tap Payments GCC
            </div>
            <p className="text-[10px] text-zinc-600 text-center mt-2">
              Base ledger amount: {formatMoney(totalBhd, "BHD")}
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}
