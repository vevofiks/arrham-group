"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Edit,
  FolderTree,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const EMPTY_FORM = {
  name: "",
  description: "",
  image: "",
  sortOrder: 0,
  active: true,
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [storageMode, setStorageMode] = useState("local");

  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/categories?all=1", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load categories");
      const data = await res.json();
      setCategories(data.categories || []);
      setStorageMode(data.storageMode || "local");
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.slug?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const stats = useMemo(() => {
    const totalLinked = categories.reduce((sum, c) => sum + Number(c.productCount || 0), 0);
    return {
      total: categories.length,
      active: categories.filter((c) => c.active !== false).length,
      linkedProducts: totalLinked,
      empty: categories.filter((c) => Number(c.productCount || 0) === 0).length,
    };
  }, [categories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, sortOrder: categories.length });
    setShowDialog(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name || "",
      description: cat.description || "",
      image: cat.image || "",
      sortOrder: Number(cat.sortOrder || 0),
      active: cat.active !== false,
    });
    setShowDialog(true);
  };

  const handleUploadImage = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setUploading(true);
    try {
      // Try Cloudinary first if configured
      try {
        const timestamp = Math.round(Date.now() / 1000);
        const folder = "arrham-store-categories";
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
              if (cloudData.secure_url) {
                setForm((prev) => ({ ...prev, image: cloudData.secure_url }));
                toast.success("Category image uploaded");
                return;
              }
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
      if (!localRes.ok) throw new Error(localData.error || "Upload failed");
      setForm((prev) => ({ ...prev, image: localData.url }));
      toast.success("Category image uploaded");
    } catch (err) {
      toast.error(err.message || "Could not upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Category name is required");
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/categories/${editing._id}` : "/api/categories";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          image: form.image.trim(),
          sortOrder: Number(form.sortOrder || 0),
          active: form.active,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save category");
      if (!editing && data.existed) {
        toast.info(`Category "${data.category.name}" already exists`);
      } else {
        toast.success(editing ? "Category updated" : "Category created");
      }
      setShowDialog(false);
      fetchCategories();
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
      const res = await fetch(`/api/categories/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Category deleted");
      setConfirmOpen(false);
      setDeleteTarget(null);
      fetchCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Categories</h2>
          <p className="text-sm text-muted-foreground">
            Organize your Films Store into categories before adding products.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/products">
              View Products
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button onClick={openCreate} className="cursor-pointer">
            <Plus className="h-4 w-4" />
            Create Category
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium">Total Categories</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1 border-primary/25 bg-primary/5">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium text-primary">Active</CardDescription>
            <CardTitle className="text-2xl font-bold text-primary">{stats.active}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium">Linked Products</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.linkedProducts}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs font-medium">Empty Categories</CardDescription>
            <CardTitle className="text-2xl font-bold text-amber-600">{stats.empty}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {storageMode === "local" && (
        <div className="rounded-lg border bg-card px-4 py-2.5 text-xs text-muted-foreground">
          <strong className="text-foreground">Local persistence active:</strong> Categories are
          stored in <code className="rounded bg-muted px-1 py-0.5">.data/store.json</code>. Connect{" "}
          <code className="rounded bg-muted px-1 py-0.5">MONGODB_URI</code> for cloud MongoDB.
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search categories..."
          className="pl-9 bg-card"
        />
      </div>

      {/* Categories Table */}
      <Card className="py-0 gap-0 overflow-hidden">
        {loading ? (
          <CardContent className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        ) : filtered.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <FolderTree className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">
              {search.trim() ? "No matching categories" : "No categories created yet"}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground mb-4">
              {search.trim()
                ? "Try another search term."
                : "Create categories like Automotive Window Film, PPF, or Architectural DI-NOC."}
            </p>
            {!search.trim() && (
              <Button onClick={openCreate} className="cursor-pointer">
                <Plus className="h-4 w-4" />
                Create First Category
              </Button>
            )}
          </CardContent>
        ) : (
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((cat) => (
                <TableRow key={cat._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="h-10 w-10 rounded-lg border object-cover shrink-0"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border bg-accent text-primary shrink-0">
                          <FolderTree className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">{cat.name}</p>
                        {cat.description && (
                          <p className="text-xs text-muted-foreground truncate max-w-xs">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {cat.slug}
                  </TableCell>
                  <TableCell>
                    <Link href={`/admin/products?category=${encodeURIComponent(cat.name)}`}>
                      <Badge variant="secondary" className="hover:bg-primary hover:text-primary-foreground transition-colors">
                        {cat.productCount || 0} product(s)
                      </Badge>
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {Number(cat.sortOrder || 0)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        cat.active !== false
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-border bg-muted text-muted-foreground"
                      }
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {cat.active !== false ? "Active" : "Hidden"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="outline" size="sm" asChild className="h-8 text-xs">
                        <Link href={`/admin/products?category=${encodeURIComponent(cat.name)}`}>
                          Add / View
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => openEdit(cat)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                        onClick={() => {
                          setDeleteTarget(cat);
                          setConfirmOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Category" : "Create Category"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Renaming a category automatically updates all products inside it."
                : "Categories organize products on both the Admin Console and Storefront."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name *</Label>
              <Input
                id="cat-name"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Automotive Window Film"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Short summary for this category (optional)"
              />
            </div>

            {/* Category image */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <ImagePlus className="h-3.5 w-3.5" />
                Category Image (Optional)
              </Label>
              <div className="flex items-center gap-3">
                <Input
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="Paste image URL or upload..."
                  className="flex-1"
                />
                <Button asChild type="button" variant="outline" size="sm" className="cursor-pointer shrink-0">
                  <label>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleUploadImage(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </Button>
              </div>
              {form.image && (
                <div className="relative inline-block overflow-hidden rounded-lg border bg-muted/40">
                  <img src={form.image} alt="Preview" className="h-20 w-28 object-cover" />
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, image: "" }))}
                    className="absolute top-1 right-1 rounded-full bg-destructive p-0.5 text-white cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5">
                <Label htmlFor="cat-order">Display Order</Label>
                <Input
                  id="cat-order"
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
                />
              </div>
              <label className="flex h-9 items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                <span>Active in Storefront</span>
              </label>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDialog(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploading} className="cursor-pointer">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete <strong className="text-foreground">&ldquo;{deleteTarget?.name || ""}&rdquo;</strong>.
              Categories that still contain products cannot be deleted.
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
