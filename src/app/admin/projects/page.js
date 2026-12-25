"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Briefcase, Edit, Eye, Loader2, MapPin, Plus, Search, Trash2, Upload, Video, X } from "lucide-react";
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

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const MAX_IMAGES_PER_UPLOAD = 20;
const MAX_TOTAL_IMAGES = 50;
const SELECT_CLS =
  "border-input flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

const EMPTY_FORM = {
  name: "",
  location: "",
  status: "Ongoing",
  description: "",
  mainContractor: "",
  clientName: "",
  images: [],
};

const projectSchema = yup.object().shape({
  name: yup.string().required("Project name is required").min(2, "Name must be at least 2 characters"),
  description: yup.string().required("Description is required"),
});

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("create");
  const [selectedProject, setSelectedProject] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imagePreview, setImagePreview] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const isVideo = (url) => {
    if (typeof url !== "string") return false;
    return url.includes("video/preview") || url.includes("video") || Boolean(url.match(/\.(mp4|webm|ogg|mov|mkv)$/i));
  };

  useEffect(() => {
    fetch("/api/branches/")
      .then((res) => res.json())
      .then((data) => setBranches(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching branches:", err));
  }, []);

  const fetchProjects = useCallback(async () => {
    if (!selectedBranch) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/?branchId=${selectedBranch}`);
      const data = await res.json();
      setProjects(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching projects:", error);
      toast.error("Failed to fetch projects");
    } finally {
      setLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    if (selectedBranch) fetchProjects();
    else setProjects([]);
  }, [selectedBranch, fetchProjects]);

  const openModal = (type, project = null) => {
    setModalType(type);
    setSelectedProject(project);
    if (type === "edit" && project) {
      setFormData({
        name: project.name || "",
        location: project.location || "",
        status: project.status || "Ongoing",
        description: project.description || "",
        mainContractor: project.mainContractor || "",
        clientName: project.clientName || "",
        images: project.images || [],
      });
      setImagePreview(project.images || []);
    } else if (type === "create") {
      setFormData(EMPTY_FORM);
      setImagePreview([]);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedProject(null);
    setFormData(EMPTY_FORM);
    setImagePreview([]);
    setUploadProgress(null);
  };

  const validateAndAddFiles = (files) => {
    if (files.length === 0) return;
    if (files.length > MAX_IMAGES_PER_UPLOAD) {
      toast.error(`Maximum ${MAX_IMAGES_PER_UPLOAD} files at once`);
      return;
    }
    if (modalType === "edit" && imagePreview.length + files.length > MAX_TOTAL_IMAGES) {
      toast.error(`Total media cannot exceed ${MAX_TOTAL_IMAGES} files`);
      return;
    }
    const oversized = files.filter((f) => f.size > MAX_FILE_SIZE);
    if (oversized.length > 0) {
      toast.error(`File(s) exceed 100MB: ${oversized.map((f) => f.name).join(", ")}`);
      return;
    }
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview((prev) => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
    setFormData((prev) => ({ ...prev, images: [...prev.images, ...files] }));
  };

  const uploadToCloudinary = async (file) => {
    const timestamp = Math.round(Date.now() / 1000);
    const folder = "projects";
    const signRes = await fetch("/api/upload/sign", {
      method: "POST",
      body: JSON.stringify({ folder, timestamp }),
    });
    const { signature, api_key, cloud_name } = await signRes.json();

    const fd = new FormData();
    fd.append("file", file);
    fd.append("api_key", api_key);
    fd.append("timestamp", timestamp);
    fd.append("signature", signature);
    fd.append("folder", folder);

    const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloud_name}/auto/upload`, {
      method: "POST",
      body: fd,
    });
    const result = await uploadRes.json();
    if (result.secure_url) return result.secure_url;
    throw new Error(result.error?.message || "Cloudinary upload failed");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await projectSchema.validate(formData, { abortEarly: false });
    } catch (err) {
      toast.error(err.inner?.[0]?.message || "Please check the form");
      return;
    }

    setSubmitLoading(true);
    try {
      const newMediaUrls = [];
      const newFiles = formData.images.filter((img) => img instanceof File);
      if (newFiles.length > 0) {
        setUploadProgress({ current: 0, total: newFiles.length });
        for (let i = 0; i < newFiles.length; i++) {
          setUploadProgress({ current: i + 1, total: newFiles.length });
          const url = await uploadToCloudinary(newFiles[i]);
          newMediaUrls.push(url);
        }
      }

      const body = new FormData();
      body.append("branchId", selectedBranch);
      body.append("name", formData.name);
      body.append("location", formData.location);
      body.append("status", formData.status);
      body.append("mainContractor", formData.mainContractor || "");
      body.append("clientName", formData.clientName || "");
      body.append("description", formData.description || "");
      formData.images.forEach((img) => {
        if (typeof img === "string") body.append("existingImages", img);
      });
      newMediaUrls.forEach((url) => body.append("images", url));

      const url = modalType === "create" ? "/api/projects/" : `/api/projects/${selectedProject._id}/`;
      const method = modalType === "create" ? "POST" : "PUT";
      const res = await fetch(url, { method, body });
      if (res.ok) {
        toast.success(modalType === "create" ? "Project created" : "Project updated");
        fetchProjects();
        closeModal();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || "Failed to save project");
      }
    } catch (err) {
      toast.error(err.message || "Error saving project");
    } finally {
      setSubmitLoading(false);
      setUploadProgress(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/projects/${deleteTarget._id}/`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Project deleted");
        fetchProjects();
      } else {
        toast.error("Failed to delete project");
      }
    } catch {
      toast.error("Failed to delete project");
    } finally {
      setDeleteLoading(false);
      setConfirmOpen(false);
      setDeleteTarget(null);
    }
  };

  const filteredProjects = projects.filter((p) =>
    (p.name || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const statusBadgeClass = (status) => {
    if (status === "Completed") return "border-emerald-200 bg-emerald-50 text-emerald-700";
    if (status === "On Hold") return "border-amber-200 bg-amber-50 text-amber-700";
    return "border-teal-200 bg-teal-50 text-teal-700";
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Projects</h2>
          <p className="text-sm text-muted-foreground">
            Create, update, and manage branch project portfolios and media.
          </p>
        </div>
        <Button onClick={() => openModal("create")} disabled={!selectedBranch} className="cursor-pointer w-fit">
          <Plus className="h-4 w-4" />
          Add Project
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">Total Projects</CardDescription>
            <CardTitle className="text-2xl font-bold">{projects.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">Ongoing</CardDescription>
            <CardTitle className="text-2xl font-bold text-primary">
              {projects.filter((p) => p.status === "Ongoing").length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1 col-span-2 sm:col-span-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">Completed</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600">
              {projects.filter((p) => p.status === "Completed").length}
            </CardTitle>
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
            placeholder="Search projects..."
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
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((p) => (
            <Card key={p._id} className="py-0 gap-0 overflow-hidden transition-shadow hover:shadow-md flex flex-col">
              {p.images?.[0] && (
                <div className="relative h-44 border-b bg-zinc-950">
                  {isVideo(p.images[0]) ? (
                    <div className="flex h-full w-full items-center justify-center text-white/80">
                      <Video className="h-10 w-10" />
                    </div>
                  ) : (
                    <Image src={p.images[0]} alt={p.name} fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
                  )}
                  <Badge variant="outline" className={`absolute top-2.5 right-2.5 bg-white/95 ${statusBadgeClass(p.status)}`}>
                    {p.status || "Ongoing"}
                  </Badge>
                  {p.images.length > 1 && (
                    <Badge variant="secondary" className="absolute bottom-2 left-2 bg-black/75 text-white border-transparent">
                      {p.images.length} files
                    </Badge>
                  )}
                </div>
              )}
              <CardContent className="flex flex-1 flex-col p-5">
                <h3 className="text-base font-semibold line-clamp-1">{p.name}</h3>
                {p.location && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    {p.location}
                  </p>
                )}
                <p className="mt-2 flex-1 text-xs text-muted-foreground line-clamp-2">{p.description}</p>
                <Separator className="my-4" />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground truncate max-w-[140px]">
                    {p.clientName || p.mainContractor || "—"}
                  </span>
                  <div className="flex gap-1">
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
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed py-16 text-center">
          <CardContent className="flex flex-col items-center gap-2">
            <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Briefcase className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">No projects found</h3>
            <p className="text-sm text-muted-foreground">
              {selectedBranch ? "Start by adding your first project." : "Select a branch above to view its projects."}
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={showModal} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {modalType === "create"
                ? "Create Project"
                : modalType === "edit"
                ? "Edit Project"
                : "Project Details"}
            </DialogTitle>
            <DialogDescription>
              {modalType === "view" ? "Review project details and media." : "Upload images or videos directly to Cloudinary."}
            </DialogDescription>
          </DialogHeader>

          {modalType === "view" && selectedProject ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Project Name</p>
                  <p className="text-sm font-semibold">{selectedProject.name}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant="outline" className={`mt-1 ${statusBadgeClass(selectedProject.status)}`}>
                    {selectedProject.status}
                  </Badge>
                </div>
                {selectedProject.location && (
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Location</p>
                    <p className="text-sm">{selectedProject.location}</p>
                  </div>
                )}
                {selectedProject.clientName && (
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Client</p>
                    <p className="text-sm">{selectedProject.clientName}</p>
                  </div>
                )}
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">Description</p>
                <p className="mt-1 text-sm whitespace-pre-wrap">{selectedProject.description}</p>
              </div>
              {selectedProject.images?.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {selectedProject.images.map((media, i) => (
                    <div key={i} className="relative h-28 overflow-hidden rounded-lg border bg-zinc-950">
                      {isVideo(media) ? (
                        <video src={media} controls className="h-full w-full object-cover" />
                      ) : (
                        <Image src={media} alt={`Media ${i + 1}`} fill className="object-cover" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Project Name *</Label>
                  <Input
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter project name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Location</Label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="City, Country"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className={SELECT_CLS}
                  >
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Main Contractor</Label>
                  <Input
                    value={formData.mainContractor}
                    onChange={(e) => setFormData({ ...formData, mainContractor: e.target.value })}
                    placeholder="Optional"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Client Name</Label>
                  <Input
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Description *</Label>
                <Textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the project scope..."
                />
              </div>

              <div className="space-y-2">
                <Label>Images & Videos</Label>
                <div
                  className={`rounded-lg border-2 border-dashed p-6 text-center transition ${
                    isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/30"
                  }`}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    validateAndAddFiles(Array.from(e.dataTransfer.files));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                >
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={(e) => {
                      validateAndAddFiles(Array.from(e.target.files || []));
                      e.target.value = "";
                    }}
                    className="hidden"
                    id="project-media-upload"
                  />
                  <label htmlFor="project-media-upload" className="block cursor-pointer">
                    <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Drop images/videos here or click to upload (up to {MAX_IMAGES_PER_UPLOAD} at once)
                    </p>
                  </label>
                </div>

                {imagePreview.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-1">
                    {imagePreview.map((media, i) => (
                      <div key={i} className="group relative h-24 overflow-hidden rounded-lg border bg-zinc-950">
                        {isVideo(media) ? (
                          <div className="flex h-full w-full items-center justify-center text-white/80">
                            <Video className="h-6 w-6" />
                          </div>
                        ) : (
                          <Image src={media} alt={`Preview ${i + 1}`} fill unoptimized className="object-cover" />
                        )}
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

              {uploadProgress && (
                <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  Uploading media {uploadProgress.current} of {uploadProgress.total}...
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeModal} className="cursor-pointer">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitLoading} className="cursor-pointer">
                  {submitLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {uploadProgress
                    ? `Uploading ${uploadProgress.current}/${uploadProgress.total}...`
                    : modalType === "create"
                    ? "Create Project"
                    : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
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
