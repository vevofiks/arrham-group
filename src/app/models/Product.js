import mongoose from "mongoose";

const VariantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    sku: { type: String, default: "", trim: true },
    priceDeltaBhd: { type: Number, default: 0 },
    stock: { type: Number, default: 0 },
  },
  { _id: false }
);

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    sku: { type: String, default: "", trim: true },
    brand: { type: String, default: "3M", trim: true },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    productType: {
      type: String,
      enum: ["product", "service", "both"],
      default: "both",
    },
    shortDescription: { type: String, default: "" },
    description: { type: String, default: "" },
    basePriceBhd: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    images: { type: [String], default: [] },
    accentTheme: { type: String, default: "emerald" },
    specs: {
      vlt: { type: String, default: "" },
      heatRejection: { type: String, default: "" },
      uvBlock: { type: String, default: "" },
      warranty: { type: String, default: "" },
      origin: { type: String, default: "" },
    },
    variants: { type: [VariantSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Product || mongoose.model("Product", ProductSchema);
