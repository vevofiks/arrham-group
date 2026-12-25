import crypto from "crypto";
import { CURRENCIES } from "@/lib/storeConstants";

const TAP_API_BASE = "https://api.tap.company/v2";

export function getTapMode() {
  const key = process.env.TAP_SECRET_KEY?.trim() || "";
  if (!key || key.includes("xxxxxxxx")) return "demo";
  if (key.startsWith("sk_live_")) return "live";
  return "test";
}

export function isTapConfigured() {
  return getTapMode() !== "demo";
}

export function mapTapStatusToPaymentStatus(gatewayStatus) {
  const status = String(gatewayStatus || "").toUpperCase();
  if (status === "CAPTURED" || status === "AUTHORIZED") return "paid";
  if (status === "CANCELLED" || status === "VOID" || status === "ABANDONED") return "cancelled";
  if (
    status === "DECLINED" ||
    status === "FAILED" ||
    status === "RESTRICTED" ||
    status === "TIMEDOUT"
  ) {
    return "failed";
  }
  if (status === "REFUNDED") return "refunded";
  return "pending";
}

export function extractTapSummary(charge, fallbackMethodId = "src_all") {
  return {
    id: charge?.id || "",
    status: charge?.status || "INITIATED",
    amount: charge?.amount ?? null,
    currency: charge?.currency || "",
    source:
      charge?.source?.payment_method ||
      charge?.source?.id ||
      fallbackMethodId,
    cardBrand: charge?.card?.brand || charge?.source?.payment_type || null,
    cardLast4: charge?.card?.last_four || null,
    gatewayRef: charge?.reference?.gateway || null,
    paymentRef: charge?.reference?.payment || null,
    responseMessage: charge?.response?.message || null,
  };
}

function splitName(fullName = "") {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts[0] || "Guest",
    last_name: parts.slice(1).join(" ") || "Customer",
  };
}

function parsePhone(phone = "", fallbackCode = "973") {
  const cleaned = String(phone).replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) {
    const digits = cleaned.slice(1);
    for (const prefix of ["973", "966", "971", "965", "974", "968"]) {
      if (digits.startsWith(prefix)) {
        return { country_code: prefix, number: digits.slice(prefix.length) };
      }
    }
  }
  return {
    country_code: String(fallbackCode).replace(/\D/g, "") || "973",
    number: cleaned.replace(/\D/g, ""),
  };
}

export async function createTapCharge({ order, appUrl, countryPhoneCode = "+973" }) {
  const mode = getTapMode();
  const currencyCode = order.currency || "BHD";
  const currencyMeta = CURRENCIES[currencyCode] || CURRENCIES.BHD;
  const amountFormatted = Number(Number(order.pricing.total).toFixed(currencyMeta.decimals));
  const redirectUrl = `${appUrl}/store/orders?orderNumber=${encodeURIComponent(order.orderNumber)}`;

  if (mode === "demo") {
    const chargeId = `chg_demo_${crypto.randomBytes(6).toString("hex")}`;
    return {
      mode: "demo",
      chargeId,
      gatewayStatus: "INITIATED",
      redirectUrl: `${appUrl}/store/payment-sandbox?orderNumber=${encodeURIComponent(
        order.orderNumber
      )}&chargeId=${encodeURIComponent(chargeId)}`,
      rawSummary: {
        id: chargeId,
        simulated: true,
        status: "INITIATED",
        amount: amountFormatted,
        currency: currencyCode,
        source: order.payment.methodId,
      },
    };
  }

  const { first_name, last_name } = splitName(order.customer.name);
  const phone = parsePhone(order.customer.phone, countryPhoneCode);
  const postUrl = `${appUrl}/api/payments/tap/webhook`;

  const payload = {
    amount: amountFormatted,
    currency: currencyCode,
    customer_initiated: true,
    threeDSecure: true,
    save_card: false,
    description: `Arrham Group Films Store Order ${order.orderNumber}`,
    metadata: {
      orderNumber: order.orderNumber,
      orderId: order._id,
      branch: order.fulfillment?.branchId || "",
      country: order.fulfillment?.country || "BH",
    },
    reference: {
      transaction: order.orderNumber,
      order: order.orderNumber,
    },
    receipt: {
      email: true,
      sms: false,
    },
    customer: {
      first_name,
      last_name,
      email: order.customer.email,
      phone,
    },
    source: {
      id: order.payment.methodId || "src_all",
    },
    redirect: { url: redirectUrl },
  };

  // Tap requires HTTPS webhook endpoints; skip `post.url` on local http:// dev so test keys work cleanly
  if (postUrl.startsWith("https://")) {
    payload.post = { url: postUrl };
  }

  const response = await fetch(`${TAP_API_BASE}/charges`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.TAP_SECRET_KEY.trim()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    const errMsg =
      data?.errors?.[0]?.description ||
      data?.errors?.[0]?.message ||
      data?.message ||
      "Failed to initialize Tap charge";
    throw new Error(errMsg);
  }

  return {
    mode,
    chargeId: data.id,
    gatewayStatus: data.status || "INITIATED",
    redirectUrl: data?.transaction?.url || redirectUrl,
    rawSummary: extractTapSummary(data, order.payment.methodId),
  };
}

export async function retrieveTapCharge(chargeId) {
  if (!isTapConfigured()) {
    throw new Error("Tap Payments secret key is not configured");
  }
  const response = await fetch(`${TAP_API_BASE}/charges/${encodeURIComponent(chargeId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${process.env.TAP_SECRET_KEY.trim()}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const data = await response.json();
  if (!response.ok) {
    const errMsg =
      data?.errors?.[0]?.description ||
      data?.message ||
      "Failed to retrieve Tap charge";
    throw new Error(errMsg);
  }
  return data;
}

/**
 * Verifies Tap webhook HMAC-SHA256 `hashstring` header per Tap docs:
 * x_id + x_amount + x_currency + x_gateway_reference + x_payment_reference + status + x_created
 */
export function verifyTapWebhookSignature(payload, receivedHash) {
  const secret = process.env.TAP_WEBHOOK_SECRET?.trim() || process.env.TAP_SECRET_KEY?.trim();
  if (!isTapConfigured()) return true;
  if (!secret) return false;
  if (!receivedHash) return !process.env.TAP_WEBHOOK_SECRET;

  const currencyCode = payload?.currency || "BHD";
  const decimals = CURRENCIES[currencyCode]?.decimals ?? 2;
  const formattedAmount =
    payload?.amount !== undefined ? Number(payload.amount).toFixed(decimals) : "";

  const toBeHashedString = [
    `x_id${payload?.id || ""}`,
    `x_amount${formattedAmount}`,
    `x_currency${currencyCode}`,
    `x_gateway_reference${payload?.reference?.gateway || ""}`,
    `x_payment_reference${payload?.reference?.payment || ""}`,
    `status${payload?.status || ""}`,
    `x_created${payload?.transaction?.created || ""}`,
  ].join("");

  const computed = crypto
    .createHmac("sha256", secret)
    .update(toBeHashedString)
    .digest("hex");

  const a = Buffer.from(computed);
  const b = Buffer.from(String(receivedHash));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
