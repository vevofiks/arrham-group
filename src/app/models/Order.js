import mongoose from "mongoose";

const OrderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    slug: { type: String, default: "" },
    name: { type: String, required: true },
    category: { type: String, default: "" },
    fulfillmentMode: { type: String, enum: ["product", "service"], default: "product" },
    variantLabel: { type: String, default: "Standard" },
    sku: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceBhd: { type: Number, required: true },
    lineTotalBhd: { type: Number, required: true },
    unitPriceCharged: { type: Number, required: true },
    lineTotalCharged: { type: Number, required: true },
    image: { type: String, default: "" },
    accentTheme: { type: String, default: "emerald" },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
      company: { type: String, default: "", trim: true },
    },
    fulfillment: {
      hasPhysicalItems: { type: Boolean, default: false },
      hasServiceItems: { type: Boolean, default: false },
      country: { type: String, default: "BH" },
      city: { type: String, default: "" },
      addressLine: { type: String, default: "" },
      postalCode: { type: String, default: "" },
      branchId: { type: String, default: "" },
      branchName: { type: String, default: "" },
      vehicleDetails: { type: String, default: "" },
      preferredDate: { type: String, default: "" },
      notes: { type: String, default: "" },
    },
    items: { type: [OrderItemSchema], required: true },
    currency: { type: String, default: "BHD" },
    pricing: {
      subtotalBhd: { type: Number, required: true },
      shippingBhd: { type: Number, default: 0 },
      vatBhd: { type: Number, default: 0 },
      totalBhd: { type: Number, required: true },
      vatRate: { type: Number, default: 0 },
      subtotal: { type: Number, required: true },
      shipping: { type: Number, default: 0 },
      vat: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },
    payment: {
      gateway: { type: String, default: "tap" },
      mode: { type: String, enum: ["live", "test", "demo"], default: "demo" },
      methodId: { type: String, default: "src_all" },
      methodLabel: { type: String, default: "Tap GCC Checkout" },
      chargeId: { type: String, default: "" },
      status: {
        type: String,
        enum: ["pending", "paid", "failed", "cancelled", "refunded"],
        default: "pending",
      },
      gatewayStatus: { type: String, default: "INITIATED" },
      redirectUrl: { type: String, default: "" },
      paidAt: { type: Date, default: null },
      rawSummary: { type: mongoose.Schema.Types.Mixed, default: null },
    },
    orderStatus: {
      type: String,
      enum: ["pending", "confirmed", "in_progress", "shipped", "completed", "cancelled"],
      default: "pending",
    },
    stockAdjusted: { type: Boolean, default: false },
    adminNotes: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
