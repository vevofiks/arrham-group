import { NextResponse } from "next/server";
import { getPaymentMethodsForCountry } from "@/lib/storeConstants";
import { getTapMode } from "@/lib/tapPayments";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const country = searchParams.get("country") || "BH";
  const mode = getTapMode();
  const publicKey = process.env.TAP_PUBLIC_KEY?.trim() || "";
  const safePublicKey = publicKey.includes("xxxxxxxx") ? "" : publicKey;

  return NextResponse.json({
    gateway: "tap",
    mode, // "live" | "test" | "demo"
    publicKey: safePublicKey,
    methods: getPaymentMethodsForCountry(country),
  });
}
