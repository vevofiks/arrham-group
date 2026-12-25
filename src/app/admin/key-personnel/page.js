"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Edit, Eye, Loader2, Plus, Search, Trash2, Upload, UserCircle, X } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const SELECT_CLS =
  "border-input flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

const EMPTY_FORM = {
  name: "",
  position: "",
  qualification: "",
  description: "",
  yearOfExperience: "",
  profileImage: null,
};

export default function KeyPersonnelPage() {
  const [keyPersonnel, setKeyPersonnel] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("create");
  const [selectedPersonnel, setSelectedPersonnel] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imagePreview, setImagePreview] = useState("");
  const [errors, setErrors] = useState({});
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

  const fetchKeyPersonnel = useCallback(async () => {
    if (!selectedBranch) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/key-personnel/?branchId=${selectedBranch}`);
      const data = await res.json();
      setKeyPersonnel(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching key personnel:", error);
      toast.error("Failed to fetch key personnel");
    } finally {
      setLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    if (selectedBranch) fetchKeyPersonnel();
    else setKeyPersonnel([]);
  }, [selectedBranch, fetchKeyPersonnel]);

  const openModal = (type, personnel = null) => {
    setModalType(type);
    setSelectedPersonnel(personnel);
    setErrors({});
    if (type === "edit" && personnel) {
      setFormData({
        name: personnel.name || "",
        position: personnel.position || "",
        qualification: personnel.qualification || "",
        description: personnel.description || "",
        yearOfExperience: (personnel.yearOfExperience ?? 0).toString(),
        profileImage: null,
      });
      setImagePreview(personnel.profileImage || "");
    } else if (type === "create") {
      setFormData(EMPTY_FORM);
      setImagePreview("");
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedPersonnel(null);
    setFormData(EMPTY_FORM);
    setImagePreview("");
    setErrors({});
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
    setFormData((prev) => ({ ...prev, profileImage: file }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const schema = yup.object().shape({
      name: yup.string().required("Name is required").min(2, "Name must be at least 2 characters"),
      position: modalType === "create" ? yup.string().required("Position is required") : yup.string(),
      qualification:
        modalType === "create" ? yup.string().required("Qualification is required") : yup.string(),
      description: yup
        .string()
        .required("Description is required")
        .max(75, "Description must not exceed 75 characters"),
      yearOfExperience: yup
        .number()
        .typeError("Years of experience must be a number")
        .required("Years of experience is required")
        .min(0, "Must be 0 or greater")
        .max(45, "Cannot exceed 45"),
    });

    try {
      await schema.validate(formData, { abortEarly: false });
      setErrors({});
    } catch (err) {
      const next = {};
      err.inner.forEach((error) => {
        next[error.path] = error.message;
      });
      setErrors(next);
      return;
    }

    setSubmitLoading(true);
    const body = new FormData();
    body.append("branchId", selectedBranch);
    body.append("name", formData.name);
    body.append("position", formData.position);
    body.append("qualification", formData.qualification);
    body.append("description", formData.description);
    body.append("yearOfExperience", formData.yearOfExperience);
    if (formData.profileImage instanceof File) body.append("profileImage", formData.profileImage);

    try {
      const url =
        modalType === "create"
          ? "/api/key-personnel/"
          : `/api/key-personnel/${selectedPersonnel._id}/`;
      const method = modalType === "create" ? "POST" : "PUT";
      const res = await fetch(url, { method, body });
      if (res.ok) {
        toast.success(modalType === "create" ? "Personnel added" : "Personnel updated");
        fetchKeyPersonnel();
        closeModal();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || "Failed to save key personnel");
      }
    } catch {
      toast.error("Failed to save key personnel");
    } finally {
      setSubmitLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/key-personnel/${deleteTarget._id}/`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Personnel deleted");
        fetchKeyPersonnel();
      } else {
        toast.error("Failed to delete personnel");
      }
    } catch {
      toast.error("Failed to delete personnel");
    } finally {
      setDeleteLoading(false);
      setConfirmOpen(false);
      setDeleteTarget(null);
    }
  };

  const filteredPersonnel = keyPersonnel.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Key Personnel</h2>
          <p className="text-sm text-muted-foreground">
            Manage leadership profiles, qualifications, and experience per branch.
          </p>
        </div>
        <Button onClick={() => openModal("create")} disabled={!selectedBranch} className="cursor-pointer w-fit">
          <Plus className="h-4 w-4" />
          Add Personnel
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
            <CardDescription className="text-xs">Personnel</CardDescription>
            <CardTitle className="text-2xl font-bold">{keyPersonnel.length}</CardTitle>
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
            placeholder="Search key personnel..."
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
      ) : filteredPersonnel.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPersonnel.map((p) => (
            <Card key={p._id} className="py-0 gap-0 overflow-hidden transition-shadow hover:shadow-md">
              {p.profileImage && (
                <div className="relative h-48 border-b bg-muted/40">
                  <Image src={p.profileImage} alt={p.name} fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
                </div>
              )}
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold">{p.name}</h3>
                  <p className="text-xs font-medium text-primary">{p.position || "Position not set"}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {p.qualification && <Badge variant="secondary">{p.qualification}</Badge>}
                    <Badge variant="outline">
                      {p.yearOfExperience} {Number(p.yearOfExperience) === 1 ? "yr" : "yrs"}
                    </Badge>
                  </div>
                </div>
                <p className="mt-3 flex-1 text-xs text-muted-foreground line-clamp-2">{p.description}</p>
                <Separator className="my-4" />
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" onClick={() => openModal("view", p)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" onClick={() => openModal("edit", p)}>
                    <Edit className="h-4 w-4" />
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
              <UserCircle className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">No key personnel found</h3>
            <p className="text-sm text-muted-foreground">
              {selectedBranch ? "Start by adding your first team member." : "Select a branch above to view key personnel."}
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={showModal} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {modalType === "create"
                ? "Add Key Personnel"
                : modalType === "edit"
                ? "Edit Key Personnel"
                : "Personnel Details"}
            </DialogTitle>
            <DialogDescription>
              {modalType === "view" ? "Review team member profile." : "Enter profile information (description max 75 characters)."}
            </DialogDescription>
          </DialogHeader>

          {modalType === "view" && selectedPersonnel ? (
            <div className="space-y-3">
              {selectedPersonnel.profileImage && (
                <div className="relative h-56 overflow-hidden rounded-lg border bg-muted/40">
                  <Image src={selectedPersonnel.profileImage} alt={selectedPersonnel.name} fill className="object-cover" />
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Name</p>
                  <p className="text-sm font-semibold">{selectedPersonnel.name}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Position</p>
                  <p className="text-sm font-semibold">{selectedPersonnel.position || "Not set"}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Qualification</p>
                  <p className="text-sm font-semibold">{selectedPersonnel.qualification || "Not set"}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Experience</p>
                  <p className="text-sm font-semibold">
                    {selectedPersonnel.yearOfExperience}{" "}
                    {Number(selectedPersonnel.yearOfExperience) === 1 ? "year" : "years"}
                  </p>
                </div>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Description</p>
                <p className="text-sm">{selectedPersonnel.description}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Full Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter full name"
                    className={errors.name ? "border-destructive" : ""}
                  />
                  {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label>Position {modalType === "create" && "*"}</Label>
                  <Input
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    placeholder="e.g. Managing Director"
                    className={errors.position ? "border-destructive" : ""}
                  />
                  {errors.position && <p className="text-xs text-destructive">{errors.position}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label>Qualification {modalType === "create" && "*"}</Label>
                  <Input
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    placeholder="e.g. M.Sc Engineering"
                    className={errors.qualification ? "border-destructive" : ""}
                  />
                  {errors.qualification && (
                    <p className="text-xs text-destructive">{errors.qualification}</p>
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Years of Experience (max 45) *</Label>
                  <Input
                    type="number"
                    min="0"
                    max="45"
                    value={formData.yearOfExperience}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, yearOfExperience: val });
                      setErrors((prev) => {
                        const next = { ...prev };
                        if (val && Number(val) > 45) next.yearOfExperience = "Cannot exceed 45";
                        else delete next.yearOfExperience;
                        return next;
                      });
                    }}
                    className={errors.yearOfExperience ? "border-destructive" : ""}
                  />
                  {errors.yearOfExperience && (
                    <p className="text-xs text-destructive">{errors.yearOfExperience}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Description *</Label>
                  <span className="text-xs text-muted-foreground">
                    {formData.description.length}/75
                  </span>
                </div>
                <Textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData({ ...formData, description: val });
                    setErrors((prev) => {
                      const next = { ...prev };
                      if (val.length > 75) next.description = "Max 75 characters";
                      else delete next.description;
                      return next;
                    });
                  }}
                  placeholder="Short bio (max 75 characters)"
                  className={errors.description ? "border-destructive" : ""}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Profile Image</Label>
                <div className="rounded-lg border-2 border-dashed bg-muted/30 p-5 text-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="personnel-image-upload"
                  />
                  <label htmlFor="personnel-image-upload" className="block cursor-pointer">
                    <Upload className="mx-auto mb-2 h-7 w-7 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">Click to upload photo (max 10MB)</p>
                  </label>
                </div>
                {imagePreview && (
                  <div className="relative inline-block rounded-lg border bg-muted/40 p-1.5">
                    <Image src={imagePreview} alt="Preview" width={128} height={128} unoptimized className="h-24 w-24 rounded object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview("");
                        setFormData((prev) => ({ ...prev, profileImage: null }));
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
                <Button type="submit" disabled={submitLoading || Object.keys(errors).length > 0} className="cursor-pointer">
                  {submitLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {modalType === "create" ? "Add Personnel" : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete personnel?</AlertDialogTitle>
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
