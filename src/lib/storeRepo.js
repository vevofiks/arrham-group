import crypto from "crypto";
import fs from "fs";
import path from "path";
import connectDB from "@/app/lib/mongodb";
import Category from "@/app/models/Category";
import Product from "@/app/models/Product";
import Order from "@/app/models/Order";
import { slugify } from "@/lib/storeConstants";

const LOCAL_DATA_DIR = path.join(process.cwd(), ".data");
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, "store.json");

export function isMongoConfigured() {
  const uri = process.env.MONGODB_URI?.trim() || "";
  if (!uri) return false;
  if (uri.includes("<user>") || uri.includes("<password>") || uri.includes("<cluster>")) {
    return false;
  }
  return true;
}

function emptyLocalStore() {
  return {
    categories: [],
    products: [],
    orders: [],
  };
}

function readLocalStore() {
  try {
    if (!fs.existsSync(LOCAL_DATA_FILE)) {
      return emptyLocalStore();
    }
    const raw = fs.readFileSync(LOCAL_DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch (err) {
    console.error("Failed to read local store:", err);
    return emptyLocalStore();
  }
}

function writeLocalStore(data) {
  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  const tmpFile = `${LOCAL_DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpFile, LOCAL_DATA_FILE);
}

function toPlain(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === "function") {
    const obj = doc.toObject();
    return { ...obj, _id: String(obj._id) };
  }
  return { ...doc, _id: String(doc._id) };
}

function applyDotPatch(target, patch) {
  const next = { ...target };
  for (const [key, value] of Object.entries(patch)) {
    if (key.includes(".")) {
      const parts = key.split(".");
      let cursor = next;
      for (let i = 0; i < parts.length - 1; i++) {
        cursor[parts[i]] = { ...(cursor[parts[i]] || {}) };
        cursor = cursor[parts[i]];
      }
      cursor[parts[parts.length - 1]] = value;
    } else {
      next[key] = value;
    }
  }
  return next;
}

/* ===========================
 * CATEGORIES
 * =========================== */

export async function listCategories({ includeInactive = false } = {}) {
  if (isMongoConfigured()) {
    await connectDB();
    const filter = includeInactive ? {} : { active: true };
    const docs = await Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean();
    return {
      mode: "mongodb",
      categories: docs.map((d) => ({ ...d, _id: String(d._id) })),
    };
  }

  const store = readLocalStore();
  let categories = [...store.categories];
  if (!includeInactive) categories = categories.filter((c) => c.active !== false);
  categories.sort(
    (a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || a.name.localeCompare(b.name)
  );
  return { mode: "local", categories };
}

export async function createCategory(payload) {
  const name = String(payload.name || "").trim();
  if (!name) throw new Error("Category name is required");
  const baseSlug = slugify(payload.slug || name) || `cat-${Date.now()}`;
  const docData = {
    name,
    slug: baseSlug,
    description: String(payload.description || "").trim(),
    image: String(payload.image || "").trim(),
    sortOrder: Number(payload.sortOrder || 0),
    active: payload.active !== false,
  };

  if (isMongoConfigured()) {
    await connectDB();
    const existing = await Category.findOne({ slug: docData.slug }).lean();
    if (existing) {
      return { mode: "mongodb", category: { ...existing, _id: String(existing._id) }, existed: true };
    }
    const created = await Category.create(docData);
    return { mode: "mongodb", category: toPlain(created), existed: false };
  }

  const store = readLocalStore();
  const existing = store.categories.find(
    (c) => c.slug === docData.slug || c.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) {
    return { mode: "local", category: existing, existed: true };
  }
  const now = new Date().toISOString();
  const created = {
    ...docData,
    _id: `cat-${crypto.randomBytes(4).toString("hex")}`,
    createdAt: now,
    updatedAt: now,
  };
  store.categories.push(created);
  writeLocalStore(store);
  return { mode: "local", category: created, existed: false };
}

export async function updateCategory(id, payload) {
  const update = {};
  if (payload.name !== undefined) update.name = String(payload.name).trim();
  if (payload.slug !== undefined) update.slug = slugify(payload.slug);
  else if (update.name) update.slug = slugify(update.name);
  if (payload.description !== undefined) update.description = String(payload.description).trim();
  if (payload.image !== undefined) update.image = String(payload.image).trim();
  if (payload.sortOrder !== undefined) update.sortOrder = Number(payload.sortOrder || 0);
  if (payload.active !== undefined) update.active = Boolean(payload.active);

  if (isMongoConfigured()) {
    await connectDB();
    const query = /^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { slug: id };
    const existing = await Category.findOne(query).lean();
    if (!existing) return { mode: "mongodb", category: null };
    const updated = await Category.findByIdAndUpdate(existing._id, update, {
      new: true,
      runValidators: true,
    }).lean();
    if (update.name && update.name !== existing.name) {
      await Product.updateMany({ category: existing.name }, { $set: { category: update.name } });
    }
    return { mode: "mongodb", category: { ...updated, _id: String(updated._id) } };
  }

  const store = readLocalStore();
  const idx = store.categories.findIndex((c) => c._id === id || c.slug === id);
  if (idx === -1) return { mode: "local", category: null };
  const oldName = store.categories[idx].name;
  const merged = {
    ...store.categories[idx],
    ...update,
    updatedAt: new Date().toISOString(),
  };
  store.categories[idx] = merged;
  if (update.name && update.name !== oldName) {
    store.products = store.products.map((p) =>
      p.category === oldName ? { ...p, category: update.name } : p
    );
  }
  writeLocalStore(store);
  return { mode: "local", category: merged };
}

export async function deleteCategory(id) {
  if (isMongoConfigured()) {
    await connectDB();
    const query = /^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { slug: id };
    const existing = await Category.findOne(query).lean();
    if (!existing) return { mode: "mongodb", deleted: false, productCount: 0 };
    const productCount = await Product.countDocuments({ category: existing.name });
    if (productCount > 0) {
      return { mode: "mongodb", deleted: false, productCount, blocked: true };
    }
    await Category.findByIdAndDelete(existing._id);
    return { mode: "mongodb", deleted: true, productCount: 0 };
  }

  const store = readLocalStore();
  const target = store.categories.find((c) => c._id === id || c.slug === id);
  if (!target) return { mode: "local", deleted: false, productCount: 0 };
  const productCount = store.products.filter((p) => p.category === target.name).length;
  if (productCount > 0) {
    return { mode: "local", deleted: false, productCount, blocked: true };
  }
  store.categories = store.categories.filter((c) => c._id !== target._id);
  writeLocalStore(store);
  return { mode: "local", deleted: true, productCount: 0 };
}

/* ===========================
 * PRODUCTS
 * =========================== */

export async function listProducts({ category, type, q, featured, includeInactive = false } = {}) {
  if (isMongoConfigured()) {
    await connectDB();
    const filter = {};
    if (!includeInactive) filter.active = true;
    if (category && category !== "All") filter.category = category;
    if (type && type !== "all") {
      if (type === "product") filter.productType = { $in: ["product", "both"] };
      else if (type === "service") filter.productType = { $in: ["service", "both"] };
    }
    if (featured === true || featured === "true") filter.featured = true;
    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { name: regex },
        { sku: regex },
        { brand: regex },
        { category: regex },
        { shortDescription: regex },
      ];
    }
    const docs = await Product.find(filter).sort({ featured: -1, createdAt: -1 }).lean();
    return {
      mode: "mongodb",
      products: docs.map((d) => ({ ...d, _id: String(d._id) })),
    };
  }

  const store = readLocalStore();
  let items = [...store.products];
  if (!includeInactive) items = items.filter((p) => p.active !== false);
  if (category && category !== "All") items = items.filter((p) => p.category === category);
  if (type && type !== "all") {
    if (type === "product") items = items.filter((p) => p.productType === "product" || p.productType === "both");
    if (type === "service") items = items.filter((p) => p.productType === "service" || p.productType === "both");
  }
  if (featured === true || featured === "true") items = items.filter((p) => p.featured);
  if (q && q.trim()) {
    const query = q.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        (p.sku || "").toLowerCase().includes(query) ||
        (p.brand || "").toLowerCase().includes(query) ||
        (p.category || "").toLowerCase().includes(query) ||
        (p.shortDescription || "").toLowerCase().includes(query)
    );
  }
  items.sort(
    (a, b) =>
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
  );
  return { mode: "local", products: items };
}

export async function getProductByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return { mode: isMongoConfigured() ? "mongodb" : "local", product: null };

  if (isMongoConfigured()) {
    await connectDB();
    let doc = null;
    if (/^[0-9a-fA-F]{24}$/.test(idOrSlug)) {
      doc = await Product.findById(idOrSlug).lean();
    }
    if (!doc) {
      doc = await Product.findOne({ slug: idOrSlug }).lean();
    }
    return { mode: "mongodb", product: doc ? { ...doc, _id: String(doc._id) } : null };
  }

  const store = readLocalStore();
  const product = store.products.find((p) => p._id === idOrSlug || p.slug === idOrSlug) || null;
  return { mode: "local", product: product ? { ...product } : null };
}

export async function createProduct(payload) {
  const categoryName = String(payload.category || "").trim();
  if (!categoryName) {
    throw new Error("Category is required");
  }

  // Ensure the category record exists so category tabs stay in sync
  await createCategory({ name: categoryName });

  const cleanSlug = slugify(payload.slug || payload.name) || `film-${Date.now()}`;
  const docData = {
    name: String(payload.name || "").trim(),
    slug: cleanSlug,
    sku: String(payload.sku || "").trim(),
    brand: String(payload.brand || "3M").trim(),
    category: categoryName,
    productType: ["product", "service", "both"].includes(payload.productType)
      ? payload.productType
      : "both",
    shortDescription: String(payload.shortDescription || "").trim(),
    description: String(payload.description || "").trim(),
    basePriceBhd: Math.max(0, Number(payload.basePriceBhd || 0)),
    stock: Math.max(0, Math.floor(Number(payload.stock || 0))),
    featured: Boolean(payload.featured),
    active: payload.active !== false,
    images: Array.isArray(payload.images) ? payload.images.filter(Boolean) : [],
    accentTheme: payload.accentTheme || "emerald",
    specs: {
      vlt: payload.specs?.vlt || "",
      heatRejection: payload.specs?.heatRejection || "",
      uvBlock: payload.specs?.uvBlock || "",
      warranty: payload.specs?.warranty || "",
      origin: payload.specs?.origin || "",
    },
    variants: Array.isArray(payload.variants)
      ? payload.variants
          .filter((v) => v && String(v.label || "").trim())
          .map((v) => ({
            label: String(v.label).trim(),
            sku: String(v.sku || "").trim(),
            priceDeltaBhd: Number(v.priceDeltaBhd || 0),
            stock: Math.max(0, Math.floor(Number(v.stock || 0))),
          }))
      : [],
  };

  if (isMongoConfigured()) {
    await connectDB();
    const existing = await Product.findOne({ slug: docData.slug }).lean();
    if (existing) {
      docData.slug = `${docData.slug}-${Date.now().toString().slice(-4)}`;
    }
    const created = await Product.create(docData);
    return { mode: "mongodb", product: toPlain(created) };
  }

  const store = readLocalStore();
  if (store.products.some((p) => p.slug === docData.slug)) {
    docData.slug = `${docData.slug}-${Date.now().toString().slice(-4)}`;
  }
  const now = new Date().toISOString();
  const created = {
    ...docData,
    _id: `prod-${crypto.randomBytes(4).toString("hex")}`,
    createdAt: now,
    updatedAt: now,
  };
  store.products.unshift(created);
  writeLocalStore(store);
  return { mode: "local", product: created };
}

export async function updateProduct(id, payload) {
  if (payload.category && String(payload.category).trim()) {
    await createCategory({ name: String(payload.category).trim() });
  }

  if (isMongoConfigured()) {
    await connectDB();
    const update = { ...payload };
    if (update.category) update.category = String(update.category).trim();
    if (update.slug) update.slug = slugify(update.slug);
    if (update.basePriceBhd !== undefined) update.basePriceBhd = Math.max(0, Number(update.basePriceBhd));
    if (update.stock !== undefined) update.stock = Math.max(0, Math.floor(Number(update.stock)));
    if (Array.isArray(update.images)) update.images = update.images.filter(Boolean);
    const updated = await Product.findByIdAndUpdate(id, update, { new: true, runValidators: true }).lean();
    return { mode: "mongodb", product: updated ? { ...updated, _id: String(updated._id) } : null };
  }

  const store = readLocalStore();
  const idx = store.products.findIndex((p) => p._id === id || p.slug === id);
  if (idx === -1) return { mode: "local", product: null };
  const merged = {
    ...store.products[idx],
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  if (payload.category) merged.category = String(payload.category).trim();
  if (payload.slug) merged.slug = slugify(payload.slug);
  if (payload.basePriceBhd !== undefined) merged.basePriceBhd = Math.max(0, Number(payload.basePriceBhd));
  if (payload.stock !== undefined) merged.stock = Math.max(0, Math.floor(Number(payload.stock)));
  if (Array.isArray(payload.images)) merged.images = payload.images.filter(Boolean);
  store.products[idx] = merged;
  writeLocalStore(store);
  return { mode: "local", product: merged };
}

export async function deleteProduct(id) {
  if (isMongoConfigured()) {
    await connectDB();
    const deleted = await Product.findByIdAndDelete(id).lean();
    return { mode: "mongodb", deleted: Boolean(deleted) };
  }

  const store = readLocalStore();
  const before = store.products.length;
  store.products = store.products.filter((p) => p._id !== id && p.slug !== id);
  if (store.products.length < before) {
    writeLocalStore(store);
    return { mode: "local", deleted: true };
  }
  return { mode: "local", deleted: false };
}

/* ===========================
 * ORDERS
 * =========================== */

export function generateOrderNumber() {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ARH-${year}-${rand}`;
}

export async function createOrder(orderData) {
  if (isMongoConfigured()) {
    await connectDB();
    const created = await Order.create(orderData);
    return { mode: "mongodb", order: toPlain(created) };
  }

  const store = readLocalStore();
  const now = new Date().toISOString();
  const created = {
    ...orderData,
    stockAdjusted: false,
    _id: `ord-${crypto.randomBytes(4).toString("hex")}`,
    createdAt: now,
    updatedAt: now,
  };
  store.orders.unshift(created);
  writeLocalStore(store);
  return { mode: "local", order: created };
}

export async function getOrderById(id) {
  if (!id) return { mode: isMongoConfigured() ? "mongodb" : "local", order: null };
  if (isMongoConfigured()) {
    await connectDB();
    let doc = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      doc = await Order.findById(id).lean();
    }
    if (!doc) {
      doc = await Order.findOne({ orderNumber: String(id).trim().toUpperCase() }).lean();
    }
    if (!doc) {
      doc = await Order.findOne({ orderNumber: id }).lean();
    }
    return { mode: "mongodb", order: doc ? { ...doc, _id: String(doc._id) } : null };
  }

  const store = readLocalStore();
  const order =
    store.orders.find(
      (o) => o._id === id || o.orderNumber.toUpperCase() === String(id).trim().toUpperCase()
    ) || null;
  return { mode: "local", order: order ? { ...order } : null };
}

export async function getOrderByNumberAndEmail(orderNumber, email) {
  const normalizedNum = String(orderNumber || "").trim().toUpperCase();
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedNum) return { mode: isMongoConfigured() ? "mongodb" : "local", order: null };

  if (isMongoConfigured()) {
    await connectDB();
    const query = { orderNumber: normalizedNum };
    if (normalizedEmail) query["customer.email"] = normalizedEmail;
    const doc = await Order.findOne(query).lean();
    return { mode: "mongodb", order: doc ? { ...doc, _id: String(doc._id) } : null };
  }

  const store = readLocalStore();
  const order =
    store.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === normalizedNum &&
        (!normalizedEmail || (o.customer?.email || "").toLowerCase() === normalizedEmail)
    ) || null;
  return { mode: "local", order: order ? { ...order } : null };
}

export async function getOrderByChargeId(chargeId) {
  if (!chargeId) return { mode: isMongoConfigured() ? "mongodb" : "local", order: null };
  if (isMongoConfigured()) {
    await connectDB();
    const doc = await Order.findOne({ "payment.chargeId": chargeId }).lean();
    return { mode: "mongodb", order: doc ? { ...doc, _id: String(doc._id) } : null };
  }

  const store = readLocalStore();
  const order = store.orders.find((o) => o.payment?.chargeId === chargeId) || null;
  return { mode: "local", order: order ? { ...order } : null };
}

export async function updateOrder(id, updater) {
  if (isMongoConfigured()) {
    await connectDB();
    const query = /^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { orderNumber: id };
    const updated = await Order.findOneAndUpdate(query, updater, { new: true }).lean();
    return { mode: "mongodb", order: updated ? { ...updated, _id: String(updated._id) } : null };
  }

  const store = readLocalStore();
  const idx = store.orders.findIndex((o) => o._id === id || o.orderNumber === id);
  if (idx === -1) return { mode: "local", order: null };
  const patch = updater.$set ? updater.$set : updater;
  const next = applyDotPatch(store.orders[idx], patch);
  next.updatedAt = new Date().toISOString();
  store.orders[idx] = next;
  writeLocalStore(store);
  return { mode: "local", order: next };
}

/**
 * Safely decrements product and variant stock once when an order becomes paid.
 */
export async function decrementOrderStockOnce(order) {
  if (!order || order.stockAdjusted || order.payment?.status !== "paid") {
    return order;
  }

  if (isMongoConfigured()) {
    await connectDB();
    const fresh = await Order.findOneAndUpdate(
      { _id: order._id, stockAdjusted: { $ne: true } },
      { $set: { stockAdjusted: true } },
      { new: true }
    ).lean();
    if (!fresh) return order;

    for (const item of fresh.items || []) {
      if (!item.productId || !/^[0-9a-fA-F]{24}$/.test(item.productId)) continue;
      const prod = await Product.findById(item.productId);
      if (!prod) continue;
      const qty = Math.max(1, Number(item.quantity || 1));
      prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
      if (Array.isArray(prod.variants) && prod.variants.length > 0) {
        const vIdx = prod.variants.findIndex(
          (v) => (item.sku && v.sku === item.sku) || v.label === item.variantLabel
        );
        if (vIdx > -1) {
          prod.variants[vIdx].stock = Math.max(0, Number(prod.variants[vIdx].stock || 0) - qty);
        }
      }
      await prod.save();
    }
    return { ...fresh, _id: String(fresh._id) };
  }

  const store = readLocalStore();
  const oIdx = store.orders.findIndex((o) => o._id === order._id || o.orderNumber === order.orderNumber);
  if (oIdx === -1 || store.orders[oIdx].stockAdjusted) return order;

  for (const item of store.orders[oIdx].items || []) {
    const pIdx = store.products.findIndex((p) => p._id === item.productId || p.slug === item.slug);
    if (pIdx === -1) continue;
    const qty = Math.max(1, Number(item.quantity || 1));
    const prod = { ...store.products[pIdx] };
    prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
    if (Array.isArray(prod.variants)) {
      prod.variants = prod.variants.map((v) =>
        (item.sku && v.sku === item.sku) || v.label === item.variantLabel
          ? { ...v, stock: Math.max(0, Number(v.stock || 0) - qty) }
          : v
      );
    }
    store.products[pIdx] = prod;
  }

  store.orders[oIdx] = {
    ...store.orders[oIdx],
    stockAdjusted: true,
    updatedAt: new Date().toISOString(),
  };
  writeLocalStore(store);
  return store.orders[oIdx];
}

export async function listOrders({ paymentStatus, orderStatus, q } = {}) {
  if (isMongoConfigured()) {
    await connectDB();
    const filter = {};
    if (paymentStatus && paymentStatus !== "all") filter["payment.status"] = paymentStatus;
    if (orderStatus && orderStatus !== "all") filter.orderStatus = orderStatus;
    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { orderNumber: regex },
        { "customer.name": regex },
        { "customer.email": regex },
        { "customer.phone": regex },
        { "payment.chargeId": regex },
      ];
    }
    const docs = await Order.find(filter).sort({ createdAt: -1 }).lean();
    return {
      mode: "mongodb",
      orders: docs.map((d) => ({ ...d, _id: String(d._id) })),
    };
  }

  const store = readLocalStore();
  let orders = [...store.orders];
  if (paymentStatus && paymentStatus !== "all") {
    orders = orders.filter((o) => o.payment?.status === paymentStatus);
  }
  if (orderStatus && orderStatus !== "all") {
    orders = orders.filter((o) => o.orderStatus === orderStatus);
  }
  if (q && q.trim()) {
    const query = q.trim().toLowerCase();
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(query) ||
        (o.customer?.name || "").toLowerCase().includes(query) ||
        (o.customer?.email || "").toLowerCase().includes(query) ||
        (o.customer?.phone || "").toLowerCase().includes(query) ||
        (o.payment?.chargeId || "").toLowerCase().includes(query)
    );
  }
  return { mode: "local", orders };
}

export async function deleteOrder(id) {
  if (isMongoConfigured()) {
    await connectDB();
    const query = /^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { orderNumber: id };
    const deleted = await Order.findOneAndDelete(query).lean();
    return { mode: "mongodb", deleted: Boolean(deleted) };
  }

  const store = readLocalStore();
  const before = store.orders.length;
  store.orders = store.orders.filter((o) => o._id !== id && o.orderNumber !== id);
  if (store.orders.length < before) {
    writeLocalStore(store);
    return { mode: "local", deleted: true };
  }
  return { mode: "local", deleted: false };
}
