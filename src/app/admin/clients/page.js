"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Building2, Edit, Eye, Loader2, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import * as yup from "yup";
import { Badge } from "@/components/ui/badge";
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

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const SELECT_CLS =
  "border-input flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

const clientSchema = yup.object().shape({
  companyName: yup.string().required("Company name is required").min(2, "Company name must be at least 2 characters"),
});

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("create");
  const [selectedClient, setSelectedClient] = useState(null);
  const [formData, setFormData] = useState({ companyName: "", images: [] });
  const [imagePreview, setImagePreview] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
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

  const fetchClients = useCallback(async () => {
    if (!selectedBranch) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/clients/?branchId=${selectedBranch}`);
      const data = await res.json();
      setClients(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching clients:", error);
      toast.error("Failed to fetch clients");
    } finally {
      setLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    if (selectedBranch) fetchClients();
    else setClients([]);
  }, [selectedBranch, fetchClients]);

  const openModal = (type, client = null) => {
    setModalType(type);
    setSelectedClient(client);
    if (type === "edit" && client) {
      setFormData({ companyName: client.companyName, images: client.images || [] });
      setImagePreview(client.images || []);
    } else if (type === "create") {
      setFormData({ companyName: "", images: [] });
      setImagePreview([]);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedClient(null);
    setFormData({ companyName: "", images: [] });
    setImagePreview([]);
  };

  const processFiles = (files) => {
    const oversized = files.filter((f) => f.size > MAX_FILE_SIZE);
    if (oversized.length > 0) {
      toast.error(`File(s) exceed 10MB: ${oversized.map((f) => f.name).join(", ")}`);
      return;
    }
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview((prev) => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
    setFormData((prev) => ({ ...prev, images: [...prev.images, ...files] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await clientSchema.validate(formData, { abortEarly: false });
    } catch (err) {
      toast.error(err.inner?.[0]?.message || "Please check the form");
      return;
    }

    setSubmitLoading(true);
    const body = new FormData();
    body.append("branchId", selectedBranch);
    body.append("companyName", formData.companyName);
    formData.images.forEach((image) => {
      if (typeof image === "string") body.append("existingImages", image);
      else if (image instanceof File) body.append("images", image);
    });

    try {
      const url = modalType === "create" ? "/api/clients/" : `/api/clients/${selectedClient._id}/`;
      const method = modalType === "create" ? "POST" : "PUT";
      const res = await fetch(url, { method, body });
      if (res.ok) {
        toast.success(modalType === "create" ? "Client created" : "Client updated");
        fetchClients();
        closeModal();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || "Failed to save client");
      }
    } catch {
      toast.error("Failed to save client");
    } finally {
      setSubmitLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/clients/${deleteTarget._id}/`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Client deleted");
        fetchClients();
      } else {
        toast.error("Failed to delete client");
      }
    } catch {
      toast.error("Failed to delete client");
    } finally {
      setDeleteLoading(false);
      setConfirmOpen(false);
      setDeleteTarget(null);
    }
  };

  const filteredClients = clients.filter((c) =>
    c.companyName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Clients</h2>
          <p className="text-sm text-muted-foreground">
            Create, update, and manage client companies and logos per branch.
          </p>
        </div>
        <Button onClick={() => openModal("create")} disabled={!selectedBranch} className="cursor-pointer w-fit">
          <Plus className="h-4 w-4" />
          Add Client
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
            <CardDescription className="text-xs">Clients</CardDescription>
            <CardTitle className="text-2xl font-bold">{clients.length}</CardTitle>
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
            placeholder="Search clients..."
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
      ) : filteredClients.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredClients.map((c) => (
            <Card key={c._id} className="py-0 gap-0 overflow-hidden transition-shadow hover:shadow-md">
              {c.images?.[0] && (
                <div className="relative h-44 border-b bg-muted/40">
                  <Image src={c.images[0]} alt={c.companyName} fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
                  {c.images.length > 1 && (
                    <Badge variant="secondary" className="absolute bottom-2 left-2 bg-black/75 text-white border-transparent">
                      {c.images.length} images
                    </Badge>
                  )}
                </div>
              )}
              <CardContent className="flex flex-1 flex-col p-5">
                <h3 className="text-base font-semibold">{c.companyName}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.images?.length || 0} asset(s)
                </p>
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
              <Building2 className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">No clients found</h3>
            <p className="text-sm text-muted-foreground">
              {selectedBranch ? "Start by adding your first client." : "Select a branch above to view its clients."}
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={showModal} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {modalType === "create" ? "Create Client" : modalType === "edit" ? "Edit Client" : "Client Details"}
            </DialogTitle>
            <DialogDescription>
              {modalType === "view" ? "Review client information and media." : "Manage client company details and images."}
            </DialogDescription>
          </DialogHeader>

          {modalType === "view" && selectedClient ? (
            <div className="space-y-4">
              <div className="rounded-lg border p-3.5">
                <p className="text-xs text-muted-foreground">Company Name</p>
                <p className="text-sm font-semibold">{selectedClient.companyName}</p>
              </div>
              {selectedClient.images?.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {selectedClient.images.map((img, i) => (
                    <div key={i} className="relative h-28 overflow-hidden rounded-lg border bg-muted/40">
                      <Image src={img} alt={`Client ${i + 1}`} fill className="object-cover" sizes="(max-width: 768px) 50vw, 25vw" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="client-name">Company Name *</Label>
                <Input
                  id="client-name"
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="Enter company name"
                />
              </div>

              <div className="space-y-2">
                <Label>Images</Label>
                <div
                  className={`rounded-lg border-2 border-dashed p-6 text-center transition ${
                    isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/30"
                  }`}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    processFiles(Array.from(e.dataTransfer.files));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                >
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      processFiles(Array.from(e.target.files || []));
                      e.target.value = "";
                    }}
                    className="hidden"
                    id="client-image-upload"
                  />
                  <label htmlFor="client-image-upload" className="block cursor-pointer">
                    <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Drop images here or click to upload (max 10MB each)</p>
                  </label>
                </div>
                {imagePreview.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-1">
                    {imagePreview.map((img, i) => (
                      <div key={i} className="group relative h-24 overflow-hidden rounded-lg border bg-muted/40">
                        <Image src={img} alt={`Preview ${i + 1}`} fill unoptimized className="object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setImagePreview((prev) => prev.filter((_, idx) => idx !== i));
                            setFormData((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, idx) => idx !== i),
                            }));
                          }}
                          className="absolute top-1.5 right-1.5 rounded-full bg-destructive p-1 text-white opacity-0 transition group-hover:opacity-100 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeModal} className="cursor-pointer">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="cursor-pointer">
                  {submitLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {modalType === "create" ? "Create Client" : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete client?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong className="text-foreground">&ldquo;{deleteTarget?.companyName || ""}&rdquo;</strong>.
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
