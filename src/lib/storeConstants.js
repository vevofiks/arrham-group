export const DEFAULT_STORE_CATEGORIES = [
  "Automotive Window Film",
  "Paint Protection Film (PPF)",
  "Architectural & DI-NOC",
  "Commercial Window Film",
  "Smart Glass & Safety",
  "Care & Accessories",
];

// Kept for backward compatibility with any imports
export const STORE_CATEGORIES = DEFAULT_STORE_CATEGORIES;

export const GCC_COUNTRIES = [
  { code: "BH", name: "Bahrain", currency: "BHD", vatRate: 0.1, shippingFeeBhd: 2.5, phoneCode: "+973" },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", vatRate: 0.15, shippingFeeBhd: 6.0, phoneCode: "+966" },
  { code: "AE", name: "United Arab Emirates", currency: "AED", vatRate: 0.05, shippingFeeBhd: 7.5, phoneCode: "+971" },
  { code: "KW", name: "Kuwait", currency: "KWD", vatRate: 0, shippingFeeBhd: 5.5, phoneCode: "+965" },
  { code: "QA", name: "Qatar", currency: "QAR", vatRate: 0, shippingFeeBhd: 6.5, phoneCode: "+974" },
  { code: "OM", name: "Oman", currency: "OMR", vatRate: 0.05, shippingFeeBhd: 7.0, phoneCode: "+968" },
];

export const CURRENCIES = {
  BHD: { code: "BHD", label: "Bahraini Dinar", rateFromBhd: 1, decimals: 3 },
  SAR: { code: "SAR", label: "Saudi Riyal", rateFromBhd: 9.95, decimals: 2 },
  AED: { code: "AED", label: "UAE Dirham", rateFromBhd: 9.74, decimals: 2 },
  KWD: { code: "KWD", label: "Kuwaiti Dinar", rateFromBhd: 0.81, decimals: 3 },
  QAR: { code: "QAR", label: "Qatari Riyal", rateFromBhd: 9.66, decimals: 2 },
  OMR: { code: "OMR", label: "Omani Rial", rateFromBhd: 1.02, decimals: 3 },
};

export const ARRHAM_BRANCHES = [
  {
    id: "bahrain-sitrah",
    name: "Arrham Trading & Contracting — Sitrah, Bahrain",
    country: "BH",
    city: "Sitrah",
    address: "Industrial Area, Sitrah, Kingdom of Bahrain",
    phone: "+973 1747 3535",
  },
  {
    id: "ksa-khobar",
    name: "Arrham Contracting (Al Arabia) — Al Khobar, KSA",
    country: "SA",
    city: "Al Khobar",
    address: "Al Khobar, Eastern Province, Kingdom of Saudi Arabia",
    phone: "+966 13 000 0000",
  },
];

export const TAP_PAYMENT_METHODS = [
  {
    id: "src_all",
    name: "All GCC Methods (Tap Checkout)",
    subtitle: "BenefitPay, mada, KNET, Apple Pay, Visa & Mastercard",
    regions: ["BH", "SA", "AE", "KW", "QA", "OM"],
    badge: "Recommended",
  },
  {
    id: "src_bh.benefitpay",
    name: "BenefitPay",
    subtitle: "Instant Bahrain QR wallet & local debit",
    regions: ["BH"],
    badge: "Bahrain",
  },
  {
    id: "src_bh.benefit",
    name: "BENEFIT Card",
    subtitle: "Bahrain local ATM / debit card gateway",
    regions: ["BH"],
    badge: "Bahrain",
  },
  {
    id: "src_sa.mada",
    name: "mada",
    subtitle: "Saudi Arabia local debit card network",
    regions: ["SA"],
    badge: "Saudi Arabia",
  },
  {
    id: "src_sa.stcpay",
    name: "STC Pay",
    subtitle: "Saudi Arabia mobile wallet payment",
    regions: ["SA"],
    badge: "Saudi Arabia",
  },
  {
    id: "src_kw.knet",
    name: "KNET",
    subtitle: "Kuwait local debit card network",
    regions: ["KW"],
    badge: "Kuwait",
  },
  {
    id: "src_apple_pay",
    name: "Apple Pay",
    subtitle: "Fast one-tap checkout on supported devices",
    regions: ["BH", "SA", "AE", "KW", "QA", "OM"],
    badge: "Express",
  },
  {
    id: "src_card",
    name: "Visa / Mastercard",
    subtitle: "GCC & international credit or debit cards",
    regions: ["BH", "SA", "AE", "KW", "QA", "OM"],
    badge: "Cards",
  },
  {
    id: "src_tabby.installments",
    name: "Tabby (BNPL)",
    subtitle: "Split into 4 interest-free monthly payments",
    regions: ["SA", "AE", "KW", "BH"],
    badge: "4 Payments",
  },
];

export function getPaymentMethodsForCountry(countryCode = "BH") {
  const code = String(countryCode || "BH").toUpperCase();
  const matched = TAP_PAYMENT_METHODS.filter((m) => m.regions.includes(code));
  return matched.length > 0 ? matched : TAP_PAYMENT_METHODS;
}

export const PAYMENT_STATUS_META = {
  pending: {
    label: "Pending",
    className: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    lightClassName: "bg-amber-50 text-amber-700 border-amber-200",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    lightClassName: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  failed: {
    label: "Failed",
    className: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    lightClassName: "bg-rose-50 text-rose-700 border-rose-200",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-slate-500/15 text-slate-400 border-slate-500/30",
    lightClassName: "bg-slate-100 text-slate-700 border-slate-200",
  },
  refunded: {
    label: "Refunded",
    className: "bg-purple-500/15 text-purple-400 border-purple-500/30",
    lightClassName: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

export const ORDER_STATUS_OPTIONS = [
  "pending",
  "confirmed",
  "in_progress",
  "shipped",
  "completed",
  "cancelled",
];

export const ORDER_STATUS_META = {
  pending: { label: "Pending", className: "bg-amber-100 text-amber-800 border-amber-200" },
  confirmed: { label: "Confirmed", className: "bg-blue-100 text-blue-800 border-blue-200" },
  in_progress: { label: "In Progress", className: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  shipped: { label: "Shipped", className: "bg-cyan-100 text-cyan-800 border-cyan-200" },
  completed: { label: "Completed", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  cancelled: { label: "Cancelled", className: "bg-rose-100 text-rose-800 border-rose-200" },
};

export function convertFromBhd(amountBhd, currencyCode = "BHD") {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.BHD;
  const converted = Number(amountBhd || 0) * currency.rateFromBhd;
  return Number(converted.toFixed(currency.decimals));
}

export function formatMoney(amount, currencyCode = "BHD") {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.BHD;
  const value = Number(amount || 0);
  return `${currency.code} ${value.toFixed(currency.decimals)}`;
}

export function formatFromBhd(amountBhd, currencyCode = "BHD") {
  return formatMoney(convertFromBhd(amountBhd, currencyCode), currencyCode);
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getCountryMeta(code = "BH") {
  return GCC_COUNTRIES.find((c) => c.code === code) || GCC_COUNTRIES[0];
}
