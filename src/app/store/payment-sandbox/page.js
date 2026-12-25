"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/storeConstants";

function SandboxInner() {
  const params = useSearchParams();
  const router = useRouter();
  const orderNumber = params.get("orderNumber") || "";
  const chargeId = params.get("chargeId") || "";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRail, setSelectedRail] = useState("BenefitPay (Sandbox)");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!orderNumber) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(
          `/api/payments/tap/verify?orderNumber=${encodeURIComponent(orderNumber)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (res.ok) {
          setOrder(data.order);
          if (data.order?.payment?.methodLabel) {
            setSelectedRail(`${data.order.payment.methodLabel} (Sandbox)`);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orderNumber]);

  const simulate = async (outcome) => {
    setProcessing(true);
    try {
      const res = await fetch("/api/payments/tap/sandbox-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          outcome,
          methodLabel: selectedRail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Simulation failed");
      router.push(data.redirectUrl);
    } catch (err) {
      toast.error(err.message);
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center pt-28">
        <Loader2 className="h-8 w-8 animate-spin text-[#2ec9a2]" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white pt-32 pb-24 px-5">
      <div className="max-w-xl mx-auto rounded-3xl border border-amber-500/30 bg-zinc-950 p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <AlertCircle className="h-3.5 w-3.5" />
            Tap Payments GCC — Sandbox Simulator
          </div>
          <CreditCard className="h-5 w-5 text-[#2ec9a2]" />
        </div>

        <h1 className="text-2xl font-bold mb-2">Simulate GCC Checkout</h1>
        <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
          No Tap API keys are configured in <code className="text-zinc-200">.env.local</code> yet, so
          you can test the complete order & verification flow right here without logging into Tap.
          Add <code className="text-zinc-200">TAP_SECRET_KEY</code> to switch to real Tap Payments.
        </p>

        <div className="rounded-2xl border border-white/10 bg-black p-4 mb-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Order Number</span>
            <span className="font-mono font-semibold text-white">{orderNumber || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Charge ID</span>
            <span className="font-mono text-xs text-zinc-300">{chargeId || order?.payment?.chargeId || "—"}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-white/10">
            <span className="text-zinc-300 font-medium">Amount Due</span>
            <span className="text-xl font-bold text-[#2ec9a2]">
              {order ? formatMoney(order.pricing.total, order.currency) : "—"}
            </span>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-xs text-zinc-400 mb-2">Choose Simulated Payment Rail</label>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              "BenefitPay (BH)",
              "mada (KSA)",
              "Apple Pay",
              "Visa / Mastercard",
              "Tabby (4× BNPL)",
            ].map((rail) => {
              const label = `${rail} (Sandbox)`;
              return (
                <button
                  key={rail}
                  type="button"
                  onClick={() => setSelectedRail(label)}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                    selectedRail === label
                      ? "border-[#2ec9a2] bg-[#2ec9a2]/10 text-white"
                      : "border-white/10 bg-black text-zinc-400 hover:border-white/25"
                  }`}
                >
                  {rail}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <button
            disabled={processing || !order}
            onClick={() => simulate("success")}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2ec9a2] px-5 py-3.5 text-sm font-bold text-black hover:bg-emerald-400 disabled:opacity-50 transition cursor-pointer"
          >
            {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Simulate Payment Success (CAPTURED)
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              disabled={processing || !order}
              onClick={() => simulate("pending")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
            >
              <Clock className="h-3.5 w-3.5" />
              Leave Pending
            </button>
            <button
              disabled={processing || !order}
              onClick={() => simulate("failed")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
            >
              <XCircle className="h-3.5 w-3.5" />
              Simulate Declined
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#2ec9a2]" />
          Runs through the same server-side order update pipeline as Tap webhooks
        </div>
      </div>
    </main>
  );
}

export default function PaymentSandboxPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black text-white flex items-center justify-center pt-28">
          <Loader2 className="h-8 w-8 animate-spin text-[#2ec9a2]" />
        </div>
      }
    >
      <SandboxInner />
    </Suspense>
  );
}
