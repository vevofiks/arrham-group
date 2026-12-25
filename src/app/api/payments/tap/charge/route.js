import { NextResponse } from "next/server";
import {
  createOrder,
  generateOrderNumber,
  getProductByIdOrSlug,
  updateOrder,
} from "@/lib/storeRepo";
import {
  ARRHAM_BRANCHES,
  CURRENCIES,
  TAP_PAYMENT_METHODS,
  convertFromBhd,
  getCountryMeta,
} from "@/lib/storeConstants";
import { createTapCharge } from "@/lib/tapPayments";

export async function POST(request) {
  try {
    const body = await request.json();
    const { items, customer, fulfillment, currency: requestedCurrency, paymentMethodId } = body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
    }
    if (!customer?.name?.trim() || !customer?.email?.trim() || !customer?.phone?.trim()) {
      return NextResponse.json(
        { error: "Customer name, email, and phone number are required" },
        { status: 400 }
      );
    }

    const countryMeta = getCountryMeta(fulfillment?.country || "BH");
    const currencyCode = CURRENCIES[requestedCurrency] ? requestedCurrency : countryMeta.currency;
    const methodObj =
      TAP_PAYMENT_METHODS.find((m) => m.id === paymentMethodId) || TAP_PAYMENT_METHODS[0];

    // Recalculate every line item server-side from authoritative catalog/DB
    const resolvedItems = [];
    let subtotalBhd = 0;
    let hasPhysicalItems = false;
    let hasServiceItems = false;

    for (const rawItem of items) {
      const qty = Math.max(1, Math.min(50, Math.floor(Number(rawItem.quantity || 1))));
      const lookupId = rawItem.productId || rawItem.slug;
      const { product } = await getProductByIdOrSlug(lookupId);
      if (!product || product.active === false) {
        return NextResponse.json(
          { error: `Item is no longer available: ${rawItem.name || lookupId}` },
          { status: 400 }
        );
      }

      const variant =
        (product.variants || []).find(
          (v) => (rawItem.sku && v.sku === rawItem.sku) || v.label === rawItem.variantLabel
        ) || null;

      const unitPriceBhd = Math.max(
        0,
        Number(product.basePriceBhd) + Number(variant?.priceDeltaBhd || 0)
      );
      const lineTotalBhd = Number((unitPriceBhd * qty).toFixed(3));
      const unitPriceCharged = convertFromBhd(unitPriceBhd, currencyCode);
      const lineTotalCharged = Number(
        (unitPriceCharged * qty).toFixed(CURRENCIES[currencyCode].decimals)
      );

      const mode =
        product.productType === "service"
          ? "service"
          : product.productType === "product"
          ? "product"
          : rawItem.fulfillmentMode === "service"
          ? "service"
          : "product";

      if (mode === "service") hasServiceItems = true;
      else hasPhysicalItems = true;

      subtotalBhd += lineTotalBhd;

      resolvedItems.push({
        productId: product._id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        fulfillmentMode: mode,
        variantLabel: variant?.label || rawItem.variantLabel || "Standard",
        sku: variant?.sku || product.sku || "",
        quantity: qty,
        unitPriceBhd,
        lineTotalBhd,
        unitPriceCharged,
        lineTotalCharged,
        image: product.images?.[0] || "",
        accentTheme: product.accentTheme || "emerald",
      });
    }

    if (hasPhysicalItems && (!fulfillment?.city?.trim() || !fulfillment?.addressLine?.trim())) {
      return NextResponse.json(
        { error: "Shipping city and address are required for physical film products" },
        { status: 400 }
      );
    }

    const branch = ARRHAM_BRANCHES.find((b) => b.id === fulfillment?.branchId) || null;
    if (hasServiceItems && !branch) {
      return NextResponse.json(
        { error: "Please select an Arrham branch for film installation services" },
        { status: 400 }
      );
    }

    const shippingBhd = hasPhysicalItems ? countryMeta.shippingFeeBhd : 0;
    const vatBhd = Number(((subtotalBhd + shippingBhd) * countryMeta.vatRate).toFixed(3));
    const totalBhd = Number((subtotalBhd + shippingBhd + vatBhd).toFixed(3));

    const subtotal = convertFromBhd(subtotalBhd, currencyCode);
    const shipping = convertFromBhd(shippingBhd, currencyCode);
    const vat = convertFromBhd(vatBhd, currencyCode);
    const total = Number(
      (subtotal + shipping + vat).toFixed(CURRENCIES[currencyCode].decimals)
    );

    const orderNumber = generateOrderNumber();
    const { order, mode: storageMode } = await createOrder({
      orderNumber,
      customer: {
        name: customer.name.trim(),
        email: customer.email.trim().toLowerCase(),
        phone: customer.phone.trim(),
        company: customer.company?.trim() || "",
      },
      fulfillment: {
        hasPhysicalItems,
        hasServiceItems,
        country: countryMeta.code,
        city: fulfillment?.city?.trim() || "",
        addressLine: fulfillment?.addressLine?.trim() || "",
        postalCode: fulfillment?.postalCode?.trim() || "",
        branchId: branch?.id || "",
        branchName: branch?.name || "",
        vehicleDetails: fulfillment?.vehicleDetails?.trim() || "",
        preferredDate: fulfillment?.preferredDate || "",
        notes: fulfillment?.notes?.trim() || "",
      },
      items: resolvedItems,
      currency: currencyCode,
      pricing: {
        subtotalBhd: Number(subtotalBhd.toFixed(3)),
        shippingBhd,
        vatBhd,
        totalBhd,
        vatRate: countryMeta.vatRate,
        subtotal,
        shipping,
        vat,
        total,
      },
      payment: {
        gateway: "tap",
        mode: "demo",
        methodId: methodObj.id,
        methodLabel: methodObj.name,
        chargeId: "",
        status: "pending",
        gatewayStatus: "INITIATED",
        redirectUrl: "",
        paidAt: null,
        rawSummary: null,
      },
      orderStatus: "pending",
      adminNotes: "",
    });

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      request.headers.get("origin") ||
      new URL(request.url).origin;

    const charge = await createTapCharge({
      order,
      appUrl: origin,
      countryPhoneCode: countryMeta.phoneCode,
    });

    const { order: updatedOrder } = await updateOrder(order._id, {
      $set: {
        "payment.mode": charge.mode,
        "payment.chargeId": charge.chargeId,
        "payment.gatewayStatus": charge.gatewayStatus,
        "payment.redirectUrl": charge.redirectUrl,
        "payment.rawSummary": charge.rawSummary,
      },
    });

    return NextResponse.json({
      order: updatedOrder,
      redirectUrl: charge.redirectUrl,
      paymentMode: charge.mode,
      storageMode,
    });
  } catch (error) {
    console.error("POST /api/payments/tap/charge error:", error);
    return NextResponse.json(
      { error: error?.message || "Could not initialize payment" },
      { status: 500 }
    );
  }
}
