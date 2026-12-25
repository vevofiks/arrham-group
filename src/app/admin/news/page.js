"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Edit, Eye, Loader2, Newspaper, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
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

export default function NewsPage() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("create");
  const [selectedNews, setSelectedNews] = useState(null);
  const [formData, setFormData] = useState({ title: "", content: "" });
  const [submitting, setSubmitting] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchNews = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/news");
      if (!response.ok) throw new Error("Failed");
      const data = await response.json();
      setNews(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Error fetching news");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  const openModal = (type, item = null) => {
    setModalType(type);
    setSelectedNews(item);
    if (type === "create") setFormData({ title: "", content: "" });
    else if (item) setFormData({ title: item.title || "", content: item.content || "" });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedNews(null);
    setFormData({ title: "", content: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error("Please fill in title and content");
      return;
    }
    setSubmitting(true);
    try {
      const url = modalType === "create" ? "/api/news" : `/api/news/${selectedNews._id}`;
      const method = modalType === "create" ? "POST" : "PUT";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (response.ok) {
        toast.success(modalType === "create" ? "Article published" : "Article updated");
        fetchNews();
        closeModal();
      } else {
        toast.error("Error saving article");
      }
    } catch {
      toast.error("Error saving article");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/news/${deleteTarget._id}`, { method: "DELETE" });
      if (response.ok) {
        toast.success("Article deleted");
        fetchNews();
      } else {
        toast.error("Error deleting article");
      }
    } catch {
      toast.error("Error deleting article");
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
      setDeleteTarget(null);
    }
  };

  const filteredNews = news.filter(
    (item) =>
      (item.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.content || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const now = new Date();
  const thisMonthCount = news.filter((item) => {
    if (!item.createdAt) return false;
    const d = new Date(item.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">News & Updates</h2>
          <p className="text-sm text-muted-foreground">
            Create, manage, and publish Arrham Group stories and announcements.
          </p>
        </div>
        <Button onClick={() => openModal("create")} className="cursor-pointer w-fit">
          <Plus className="h-4 w-4" />
          Create Article
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">Total Articles</CardDescription>
            <CardTitle className="text-2xl font-bold">{news.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">Published</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600">{news.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardDescription className="text-xs">This Month</CardDescription>
            <CardTitle className="text-2xl font-bold">{thisMonthCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search articles..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 bg-background"
        />
      </div>

      {loading ? (
        <Card className="py-20">
          <CardContent className="flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : filteredNews.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredNews.map((item) => (
            <Card key={item._id} className="flex flex-col py-0 gap-0 overflow-hidden transition-shadow hover:shadow-md">
              <CardHeader className="px-5 pt-5 pb-2">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge variant="secondary" className="text-[11px]">
                    <Calendar className="h-3 w-3" />
                    {formatDate(item.createdAt)}
                  </Badge>
                </div>
                <CardTitle className="text-base leading-snug line-clamp-2">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col px-5 pb-5">
                <p className="flex-1 text-sm text-muted-foreground line-clamp-3">{item.content}</p>
                <Separator className="my-4" />
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" onClick={() => openModal("view", item)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" onClick={() => openModal("edit", item)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                    onClick={() => {
                      setDeleteTarget(item);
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
              <Newspaper className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">No articles found</h3>
            <p className="text-sm text-muted-foreground">
              {searchQuery ? "Try a different search term." : "Click Create Article to publish your first update."}
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={showModal} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {modalType === "create"
                ? "Create Article"
                : modalType === "edit"
                ? "Edit Article"
                : "Article Preview"}
            </DialogTitle>
            <DialogDescription>
              {modalType === "view"
                ? `Published ${formatDate(selectedNews?.createdAt)}`
                : "Write a news headline and full story content."}
            </DialogDescription>
          </DialogHeader>

          {modalType === "view" && selectedNews ? (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold leading-snug">{selectedNews.title}</h3>
              <Separator />
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {selectedNews.content}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="news-title">Headline *</Label>
                <Input
                  id="news-title"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter article title"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="news-content">Content *</Label>
                <Textarea
                  id="news-content"
                  required
                  rows={8}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write your article content..."
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeModal} className="cursor-pointer">
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="cursor-pointer">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {modalType === "create" ? "Publish Article" : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete article?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong className="text-foreground">&ldquo;{deleteTarget?.title || ""}&rdquo;</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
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
