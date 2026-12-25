"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Edit,
  FolderTree,
  ImagePlus,
  Layers,
  Loader2,
  Package,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/storeConstants";
import FilmPreviewCard from "@/app/components/FilmPreviewCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";

const SELECT_CLS =
  "border-input flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

const EMPTY_FORM = {
  name: "",
  slug: "",
  sku: "",
  brand: "3M",
  category: "",
  productType: "both",
  shortDescription: "",
  description: "",
  basePriceBhd: 0,
  stock: 10,
  featured: false,
  active: true,
  accentTheme: "emerald",
  images: [],
  specs: {
    vlt: "",
    heatRejection: "",
    uvBlock: "99.9%",
    warranty: "10 Years",
    origin: "USA / 3M Authorized",
  },
  variants: [{ label: "Standard Package", sku: "", priceDeltaBhd: 0, stock: 10 }],
};

function AdminProductsInner() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "All";

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [meta, setMeta] = useState({ storageMode: "local", paymentMode: "demo" });

  useEffect(() => {
    setCategoryFilter(initialCategory);
  }, [initialCategory]);

  // Product dialog
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newCategoryInline, setNewCategoryInline] = useState("");
  const [creatingInlineCat, setCreatingInlineCat] = useState(false);

  // Delete confirm
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products?all=1", { cache: "no-store" }),
        fetch("/api/categories?all=1", { cache: "no-store" }),
      ]);
      if (!prodRes.ok || !catRes.ok) throw new Error("Failed to load store data");
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      setProducts(prodData.products || []);
      setCategories(catData.categories || []);
      setMeta({
        storageMode: prodData.storageMode || "local",
        paymentMode: prodData.paymentMode || "demo",
      });
    } catch {
      toast.error("Failed to load products and categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const allCategoryNames = useMemo(() => {
    const names = new Set(categories.map((c) => c.name));
    products.forEach((p) => {
      if (p.category) names.add(p.category);
    });
    return Array.from(names);
  }, [categories, products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = categoryFilter === "All" || p.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchQ =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, categoryFilter, search]);

  const groupedByCategory = useMemo(() => {
    const groups = new Map();
    if (categoryFilter === "All" && !search.trim()) {
      categories.forEach((c) => groups.set(c.name, []));
    }
    filtered.forEach((p) => {
      const cat = p.category || "Uncategorized";
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(p);
    });
    return Array.from(groups.entries());
  }, [categories, filtered, categoryFilter, search]);

  const stats = {
    categories: categories.length,
    total: products.length,
    active: products.filter((p) => p.active !== false).length,
    lowStock: products.filter((p) => Number(p.stock || 0) <= 5).length,
  };

  const openCreate = (presetCategory = "") => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      category: presetCategory || allCategoryNames[0] || "",
      variants: [{ label: "Standard Package", sku: "", priceDeltaBhd: 0, stock: 10 }],
    });
    setImageUrlInput("");
    setNewCategoryInline("");
    setShowModal(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name || "",
      slug: product.slug || "",
      sku: product.sku || "",
      brand: product.brand || "3M",
      category: product.category || "",
      productType: product.productType || "both",
      shortDescription: product.shortDescription || "",
      description: product.description || "",
      basePriceBhd: product.basePriceBhd ?? 0,
      stock: product.stock ?? 0,
      featured: Boolean(product.featured),
      active: product.active !== false,
      accentTheme: product.accentTheme || "emerald",
      images: product.images || [],
      specs: {
        vlt: product.specs?.vlt || "",
        heatRejection: product.specs?.heatRejection || "",
        uvBlock: product.specs?.uvBlock || "",
        warranty: product.specs?.warranty || "",
        origin: product.specs?.origin || "",
      },
      variants:
        product.variants?.length > 0
          ? product.variants
          : [{ label: "Standard", sku: "", priceDeltaBhd: 0, stock: product.stock ?? 0 }],
    });
    setImageUrlInput("");
    setNewCategoryInline("");
    setShowModal(true);
  };

  const uploadSingleFile = async (file) => {
    if (!file.type.startsWith("image/")) {
      throw new Error(`${file.name} is not an image`);
    }

    try {
      const timestamp = Math.round(Date.now() / 1000);
      const folder = "arrham-store-films";
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder, timestamp }),
      });
      if (signRes.ok) {
        const { signature, api_key, cloud_name } = await signRes.json();
        if (signature && api_key && cloud_name) {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("api_key", api_key);
          fd.append("timestamp", String(timestamp));
          fd.append("signature", signature);
          fd.append("folder", folder);

          const cloudRes = await fetch(
            `https://api.cloudinary.com/v1_1/${cloud_name}/image/upload`,
            { method: "POST", body: fd }
          );
          if (cloudRes.ok) {
            const cloudData = await cloudRes.json();
            if (cloudData.secure_url) return cloudData.secure_url;
          }
        }
      }
    } catch {
      // Fallback to local upload
    }

    const localFd = new FormData();
    localFd.append("file", file);
    const localRes = await fetch("/api/upload/local", {
      method: "POST",
      body: localFd,
    });
    const localData = await localRes.json();
    if (!localRes.ok) {
      throw new Error(localData.error || "Image upload failed");
    }
    return localData.url;
  };

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const url = await uploadSingleFile(file);
        uploadedUrls.push(url);
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
      toast.success(
        uploadedUrls.length === 1 ? "Image uploaded" : `${uploadedUrls.length} images uploaded`
      );
    } catch (err) {
      toast.error(err.message || "Could not upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setImageUrlInput("");
  };

  const setAsCover = (idx) => {
    setForm((prev) => {
      const next = [...prev.images];
      const [picked] = next.splice(idx, 1);
      next.unshift(picked);
      return { ...prev, images: next };
    });
  };

  const handleQuickCreateCategory = async () => {
    const name = newCategoryInline.trim();
    if (!name) return;
    setCreatingInlineCat(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create category");
      setCategories((prev) =>
        prev.some((c) => c._id === data.category._id) ? prev : [...prev, data.category]
      );
      setForm((prev) => ({ ...prev, category: data.category.name }));
      setNewCategoryInline("");
      toast.success(`Category "${data.category.name}" ready`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreatingInlineCat(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Product name is required");
      return;
    }
    if (!form.category.trim()) {
      toast.error("Please select or create a category first");
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/products/${editing._id}` : "/api/products";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          category: form.category.trim(),
          basePriceBhd: Number(form.basePriceBhd),
          stock: Number(form.stock),
          variants: form.variants.filter((v) => v.label.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      toast.success(editing ? "Product updated" : "Product added to store");
      setShowModal(false);
      fetchAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/products/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Product deleted");
      setConfirmOpen(false);
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const updateVariant = (idx, key, val) => {
    setForm((prev) => {
      const next = [...prev.variants];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, variants: next };
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold tracking-tight">Products</h2>
            <Badge
              variant="outline"
              className={
                meta.paymentMode === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : meta.paymentMode === "test"
                  ? "border-teal-200 bg-teal-50 text-teal-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }
            >
              {meta.paymentMode === "live"
                ? "Tap Live"
                : meta.paymentMode === "test"
                ? "Tap Test Mode"
                : "Tap Simulator"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Create categories, upload product images, and manage your GCC films catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/categories">
              <FolderTree className="h-4 w-4" />
              Categories ({categories.length})
            </Link>
          </Button>
          <Button
            onClick={() => openCreate(categoryFilter !== "All" ? categoryFilter : "")}
            className="cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium">Categories</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight">{stats.categories}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium">Total Products</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight">{stats.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1 border-primary/25 bg-primary/5">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium text-primary">Active in Store</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight text-primary">
              {stats.active}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium">Low Stock (≤ 5)</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight text-amber-600">
              {stats.lowStock}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Storage Banner */}
      {meta.storageMode === "local" && (
        <div className="rounded-lg border bg-background px-4 py-2.5 text-xs text-muted-foreground">
          <strong className="text-foreground">Local persistence active:</strong> Catalog and orders
          are stored in <code className="rounded bg-muted px-1 py-0.5">.data/store.json</code>. Add{" "}
          <code className="rounded bg-muted px-1 py-0.5">MONGODB_URI</code> to switch to MongoDB.
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, SKU, brand, or category..."
            className="pl-9 bg-background"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={`${SELECT_CLS} sm:w-56`}
        >
          <option value="All">All Categories</option>
          {allCategoryNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {/* Category Filter Chips */}
      {allCategoryNames.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {["All", ...allCategoryNames].map((name) => {
            const active = categoryFilter === name;
            return (
              <Button
                key={name}
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => setCategoryFilter(name)}
                className="rounded-full shrink-0 cursor-pointer"
              >
                {name}
              </Button>
            );
          })}
        </div>
      )}

      {/* Category Sections */}
      {loading ? (
        <Card className="py-20">
          <CardContent className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : groupedByCategory.length === 0 ? (
        <Card className="border-dashed py-16 text-center">
          <CardContent className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Layers className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold">No categories yet</h3>
              <p className="max-w-md text-sm text-muted-foreground">
                Create your first category (e.g. Automotive Window Film, PPF, DI-NOC) and start
                adding film products with images.
              </p>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/admin/categories">
                  <FolderTree className="h-4 w-4" />
                  Create Category
                </Link>
              </Button>
              <Button variant="outline" onClick={() => openCreate("")} className="cursor-pointer">
                <Plus className="h-4 w-4" />
                Add Product Directly
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedByCategory.map(([catNameKey, catProducts]) => {
            const catObj = categories.find((c) => c.name === catNameKey);
            return (
              <Card key={catNameKey} className="py-0 gap-0 overflow-hidden">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-6 py-4">
                  <div className="space-y-0.5">
                    <CardTitle className="flex items-center gap-2 text-base">
                      {catNameKey}
                      <Badge variant="secondary">{catProducts.length}</Badge>
                    </CardTitle>
                    {catObj?.description && (
                      <CardDescription className="text-xs">{catObj.description}</CardDescription>
                    )}
                  </div>
                  <Button
                    size="sm"
                    onClick={() => openCreate(catNameKey)}
                    className="cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Product to Category
                  </Button>
                </CardHeader>

                <CardContent className="p-6">
                  {catProducts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                      <Package className="mb-2 h-8 w-8 text-muted-foreground/50" />
                      <p>No products in this category yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {catProducts.map((p) => (
                        <div
                          key={p._id}
                          className="group flex flex-col overflow-hidden rounded-xl border bg-background transition-shadow hover:shadow-md"
                        >
                          <div className="relative h-44 w-full overflow-hidden bg-zinc-950">
                            {p.images?.[0] ? (
                              <img
                                src={p.images[0]}
                                alt={p.name}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <FilmPreviewCard
                                brand={p.brand}
                                category={p.category}
                                vlt={p.specs?.vlt}
                                heatRejection={p.specs?.heatRejection}
                                accentTheme={p.accentTheme}
                                className="h-full border-0"
                              />
                            )}
                            <Badge
                              className={`absolute top-2.5 right-2.5 ${
                                p.active !== false
                                  ? "bg-emerald-600 text-white border-transparent hover:bg-emerald-600"
                                  : "bg-zinc-700 text-white border-transparent hover:bg-zinc-700"
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {p.active !== false ? "Active" : "Hidden"}
                            </Badge>
                            {p.images?.length > 1 && (
                              <Badge
                                variant="secondary"
                                className="absolute bottom-2 left-2 bg-black/75 text-white border-transparent"
                              >
                                {p.images.length} images
                              </Badge>
                            )}
                          </div>

                          <div className="flex flex-1 flex-col p-4">
                            <div className="mb-1 flex items-start justify-between gap-2">
                              <h3 className="font-semibold text-sm leading-snug line-clamp-1">
                                {p.name}
                              </h3>
                              <span className="shrink-0 text-sm font-bold">
                                {formatMoney(p.basePriceBhd, "BHD")}
                              </span>
                            </div>
                            <p className="mb-3 flex-1 text-xs text-muted-foreground line-clamp-2">
                              {p.shortDescription || p.description || "No description"}
                            </p>
                            <Separator className="mb-3" />
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">
                                Stock <strong className="text-foreground">{p.stock}</strong> ·{" "}
                                {(p.variants || []).length} var
                              </span>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 cursor-pointer"
                                  onClick={() => openEdit(p)}
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                                  onClick={() => {
                                    setDeleteTarget(p);
                                    setConfirmOpen(true);
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Dialog */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-5xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Product" : "Add Product"}</DialogTitle>
            <DialogDescription>
              Assign a category, upload images, and configure variants & specs.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProduct} className="grid grid-cols-1 gap-6 lg:grid-cols-3 pt-2">
            {/* Form Column */}
            <div className="space-y-5 lg:col-span-2">
              {/* Category Block */}
              <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  1. Category *
                </Label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className={SELECT_CLS}
                >
                  <option value="">— Select a category —</option>
                  {allCategoryNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <Input
                    value={newCategoryInline}
                    onChange={(e) => setNewCategoryInline(e.target.value)}
                    placeholder="Or create a new category..."
                    className="h-8 bg-background text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={creatingInlineCat || !newCategoryInline.trim()}
                    onClick={handleQuickCreateCategory}
                    className="cursor-pointer shrink-0"
                  >
                    {creatingInlineCat ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    Add
                  </Button>
                </div>
              </div>

              {/* Images Block */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={`space-y-3 rounded-lg border-2 border-dashed p-4 transition ${
                  dragActive ? "border-primary bg-primary/5" : "border-border bg-muted/30"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground">
                      <ImagePlus className="h-4 w-4" />
                      2. Product Images
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Drag & drop or upload. Uses Cloudinary when configured, or saves locally.
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="cursor-pointer">
                    <label>
                      {uploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {uploading ? "Uploading..." : "Upload"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          handleFilesSelected(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </Button>
                </div>

                <div className="flex gap-2">
                  <Input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste an image URL (https://...)"
                    className="h-8 bg-background text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleAddImageUrl}
                    className="cursor-pointer shrink-0"
                  >
                    Add URL
                  </Button>
                </div>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 pt-1">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className={`group relative h-24 overflow-hidden rounded-lg border-2 bg-zinc-950 ${
                          idx === 0 ? "border-primary" : "border-border"
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Product ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {idx === 0 && (
                          <Badge className="absolute top-1 left-1 px-1.5 py-0 text-[9px]">
                            Cover
                          </Badge>
                        )}
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/70 px-1.5 py-1 opacity-0 transition group-hover:opacity-100">
                          {idx > 0 ? (
                            <button
                              type="button"
                              onClick={() => setAsCover(idx)}
                              className="inline-flex items-center gap-0.5 text-[10px] text-amber-300 cursor-pointer"
                            >
                              <Star className="h-3 w-3" /> Cover
                            </button>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                images: p.images.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Core Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Product Name *</Label>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. 3M Crystalline Automotive Window Film"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Fulfillment Type</Label>
                  <select
                    value={form.productType}
                    onChange={(e) => setForm((p) => ({ ...p, productType: e.target.value }))}
                    className={SELECT_CLS}
                  >
                    <option value="both">Both (Shipped Roll + Installation)</option>
                    <option value="product">Physical Product / Roll Only</option>
                    <option value="service">Installation Service Only</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Brand</Label>
                  <Input
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Base Price (BHD) *</Label>
                  <Input
                    required
                    type="number"
                    step="0.001"
                    min="0"
                    value={form.basePriceBhd}
                    onChange={(e) => setForm((p) => ({ ...p, basePriceBhd: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Stock Quantity</Label>
                  <Input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>SKU</Label>
                  <Input
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                    placeholder="3M-CR-AUTO"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Short Description</Label>
                <Input
                  value={form.shortDescription}
                  onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Full Description</Label>
                <Textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              {/* Specs */}
              <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
                <p className="text-xs font-semibold">Technical Specifications</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    ["vlt", "VLT %"],
                    ["heatRejection", "Heat / IR Rejection"],
                    ["uvBlock", "UV Block"],
                    ["warranty", "Warranty"],
                    ["origin", "Origin"],
                  ].map(([key, label]) => (
                    <div key={key} className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">{label}</Label>
                      <Input
                        className="h-8 bg-background text-xs"
                        value={form.specs[key] || ""}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            specs: { ...p.specs, [key]: e.target.value },
                          }))
                        }
                      />
                    </div>
                  ))}
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Fallback Theme</Label>
                    <select
                      value={form.accentTheme}
                      onChange={(e) => setForm((p) => ({ ...p, accentTheme: e.target.value }))}
                      className={`${SELECT_CLS} h-8 text-xs`}
                    >
                      {["emerald", "slate", "cyan", "amber", "teal", "blue"].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Variants */}
              <div className="space-y-2.5 rounded-lg border bg-muted/30 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">Variants (Shades / Sizes / Packages)</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        variants: [
                          ...p.variants,
                          { label: "", sku: "", priceDeltaBhd: 0, stock: 5 },
                        ],
                      }))
                    }
                    className="h-7 text-xs cursor-pointer"
                  >
                    + Add Variant
                  </Button>
                </div>
                {form.variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-center gap-2">
                    <Input
                      className="col-span-5 h-8 bg-background text-xs"
                      placeholder="Variant label (e.g. CR20 SUV)"
                      value={v.label}
                      onChange={(e) => updateVariant(idx, "label", e.target.value)}
                    />
                    <Input
                      className="col-span-2 h-8 bg-background text-xs"
                      placeholder="SKU"
                      value={v.sku}
                      onChange={(e) => updateVariant(idx, "sku", e.target.value)}
                    />
                    <Input
                      type="number"
                      step="0.001"
                      className="col-span-2 h-8 bg-background text-xs"
                      placeholder="+/- BHD"
                      value={v.priceDeltaBhd}
                      onChange={(e) => updateVariant(idx, "priceDeltaBhd", Number(e.target.value))}
                    />
                    <Input
                      type="number"
                      className="col-span-2 h-8 bg-background text-xs"
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) => updateVariant(idx, "stock", Number(e.target.value))}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="col-span-1 h-8 w-8 text-destructive cursor-pointer"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          variants: p.variants.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-6 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Active (Visible in Store)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Featured / Popular Badge</span>
                </label>
              </div>

              <DialogFooter className="border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="cursor-pointer"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving || uploading} className="cursor-pointer">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? "Save Changes" : "Create Product"}
                </Button>
              </DialogFooter>
            </div>

            {/* Live Card Preview */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Live Storefront Preview
              </p>
              <div className="sticky top-4 overflow-hidden rounded-2xl border bg-black text-white shadow-lg">
                <div className="relative">
                  <FilmPreviewCard
                    image={form.images?.[0]}
                    name={form.name || "Product Name"}
                    brand={form.brand || "3M"}
                    category={form.category || "Category"}
                    vlt={form.specs?.vlt}
                    heatRejection={form.specs?.heatRejection}
                    accentTheme={form.accentTheme}
                    className="h-52"
                  />
                  {form.featured && (
                    <Badge className="absolute top-3 right-3 bg-[#2ec9a2] text-black border-transparent">
                      Popular
                    </Badge>
                  )}
                </div>
                <div className="p-4">
                  <span className="text-[11px] font-medium text-[#2ec9a2]">
                    {form.category || "Select a category"}
                  </span>
                  <h3 className="mt-1 line-clamp-2 text-base font-semibold">
                    {form.name || "Film product title"}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-zinc-400">
                    {form.shortDescription || "Short description appears here on the storefront."}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <div>
                      <p className="text-[10px] uppercase text-zinc-500">Starting from</p>
                      <p className="text-lg font-bold">{formatMoney(form.basePriceBhd, "BHD")}</p>
                    </div>
                    <span className="rounded-lg bg-[#2ec9a2] px-3 py-1.5 text-xs font-bold text-black">
                      {form.productType === "service" ? "Book" : "Add"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete{" "}
              <strong className="text-foreground">&ldquo;{deleteTarget?.name || ""}&rdquo;</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <AdminProductsInner />
    </Suspense>
  );
}
