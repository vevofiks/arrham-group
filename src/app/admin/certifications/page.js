"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Award, Edit, Eye, Loader2, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import * as yup from "yup";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const SELECT_CLS =
  "border-input flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

const certSchema = yup.object().shape({
  name: yup.string().required("Certification name is required").min(2, "Name must be at least 2 characters"),
  description: yup.string(),
});

export default function CertificationsPage() {
  const [certs, setCerts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("create");
  const [selectedCert, setSelectedCert] = useState(null);
  const [formData, setFormData] = useState({ name: "", description: "", img: null });
  const [imagePreview, setImagePreview] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetch("/api/branches/")
      .then((res) => res.json())
      .then((data) => setBranches(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching branches:", err));
  }, []);

  const fetchCerts = useCallback(async () => {
    if (!selectedBranch) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/certifications/?branchId=${selectedBranch}`);
      const data = await res.json();
      setCerts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching certifications:", error);
      toast.error("Failed to fetch certifications");
    } finally {
      setLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    if (selectedBranch) fetchCerts();
    else setCerts([]);
  }, [selectedBranch, fetchCerts]);

  const openModal = (type, cert = null) => {
    setModalType(type);
    setSelectedCert(cert);
    if (type === "edit" && cert) {
      setFormData({ name: cert.name, description: cert.description || "", img: null });
      setImagePreview(cert.img || "");
    } else if (type === "create") {
      setFormData({ name: "", description: "", img: null });
      setImagePreview("");
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedCert(null);
    setFormData({ name: "", description: "", img: null });
    setImagePreview("");
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      toast.error(`File size exceeds 10MB (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
    setFormData((prev) => ({ ...prev, img: file }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await certSchema.validate(formData, { abortEarly: false });
    } catch (err) {
      toast.error(err.inner?.[0]?.message || "Please check the form");
      return;
    }

    setSubmitLoading(true);
    const body = new FormData();
    body.append("branchId", selectedBranch);
    body.append("name", formData.name);
    if (formData.description) body.append("description", formData.description);
    if (formData.img instanceof File) body.append("img", formData.img);

    try {
      const url =
        modalType === "create"
          ? "/api/certifications/"
          : `/api/certifications/${selectedCert._id}/`;
      const method = modalType === "create" ? "POST" : "PUT";
      const res = await fetch(url, { method, body });
      if (res.ok) {
        toast.success(modalType === "create" ? "Certification created" : "Certification updated");
        fetchCerts();
        closeModal();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || "Failed to save certification");
      }
    } catch {
      toast.error("Failed to save certification");
    } finally {
      setSubmitLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/certifications/${deleteTarget._id}/`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Certification deleted");
        fetchCerts();
      } else {
        toast.error("Failed to delete certification");
      }
    } catch {
      toast.error("Failed to delete certification");
    } finally {
      setDeleteLoading(false);
      setConfirmOpen(false);
      setDeleteTarget(null);
    }
  };

  const filteredCerts = certs.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Certifications</h2>
          <p className="text-sm text-muted-foreground">
            Create, update, and manage ISO & brand certifications per branch.
          </p>
        </div>
        <Button onClick={() => openModal("create")} disabled={!selectedBranch} className="cursor-pointer w-fit">
          <Plus className="h-4 w-4" />
          Add Certification
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:max-w-md">
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">Branches</CardDescription>
            <CardTitle className="text-2xl font-bold">{branches.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">Certifications</CardDescription>
            <CardTitle className="text-2xl font-bold">{certs.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className={`${SELECT_CLS} sm:w-64`}
        >
          <option value="">Select Branch</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search certifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-background"
          />
        </div>
      </div>

      {loading ? (
        <Card className="py-20">
          <CardContent className="flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : filteredCerts.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCerts.map((c) => (
            <Card key={c._id} className="py-0 gap-0 overflow-hidden transition-shadow hover:shadow-md">
              {c.img && (
                <div className="relative h-44 border-b bg-muted/40">
                  <Image src={c.img} alt={c.name} fill className="object-contain p-4" sizes="(max-width: 768px) 100vw, 33vw" />
                </div>
              )}
              <CardContent className="flex flex-1 flex-col p-5">
                <h3 className="text-base font-semibold">{c.name}</h3>
                {c.description && (
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{c.description}</p>
                )}
                <Separator className="my-4" />
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" onClick={() => openModal("view", c)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" onClick={() => openModal("edit", c)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                    onClick={() => {
                      setDeleteTarget(c);
                      setConfirmOpen(true);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed py-16 text-center">
          <CardContent className="flex flex-col items-center gap-2">
            <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Award className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">No certifications found</h3>
            <p className="text-sm text-muted-foreground">
              {selectedBranch ? "Start by adding your first certification." : "Select a branch above to view its certifications."}
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={showModal} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {modalType === "create"
                ? "Create Certification"
                : modalType === "edit"
                ? "Edit Certification"
                : "Certification Details"}
            </DialogTitle>
            <DialogDescription>
              {modalType === "view" ? "Review certificate details." : "Manage certificate information and image."}
            </DialogDescription>
          </DialogHeader>

          {modalType === "view" && selectedCert ? (
            <div className="space-y-4">
              {selectedCert.img && (
                <div className="relative h-56 rounded-lg border bg-muted/40">
                  <Image src={selectedCert.img} alt={selectedCert.name} fill className="object-contain p-4" />
                </div>
              )}
              <div className="rounded-lg border p-3.5">
                <p className="text-xs text-muted-foreground">Certification Name</p>
                <p className="text-sm font-semibold">{selectedCert.name}</p>
              </div>
              {selectedCert.description && (
                <div className="rounded-lg border p-3.5">
                  <p className="text-xs text-muted-foreground">Description</p>
                  <p className="text-sm">{selectedCert.description}</p>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cert-name">Certification Name *</Label>
                <Input
                  id="cert-name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter certification name"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cert-desc">Description</Label>
                <Textarea
                  id="cert-desc"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter description"
                />
              </div>

              <div className="space-y-2">
                <Label>Certificate Image</Label>
                <div className="rounded-lg border-2 border-dashed bg-muted/30 p-6 text-center">
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" id="cert-image-upload" />
                  <label htmlFor="cert-image-upload" className="block cursor-pointer">
                    <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Click to upload certificate image (max 10MB)</p>
                  </label>
                </div>
                {imagePreview && (
                  <div className="relative inline-block rounded-lg border bg-muted/40 p-2">
                    <Image src={imagePreview} alt="Preview" width={180} height={140} unoptimized className="h-32 w-auto object-contain" />
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview("");
                        setFormData((prev) => ({ ...prev, img: null }));
                      }}
                      className="absolute -top-2 -right-2 rounded-full bg-destructive p-1 text-white cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeModal} className="cursor-pointer">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="cursor-pointer">
                  {submitLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {modalType === "create" ? "Create Certification" : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete certification?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong className="text-foreground">&ldquo;{deleteTarget?.name || ""}&rdquo;</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteLoading}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
