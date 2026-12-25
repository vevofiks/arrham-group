"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Eye,
  Loader2,
  MapPin,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import {
  ORDER_STATUS_META,
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_META,
  formatMoney,
} from "@/lib/storeConstants";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const SELECT_CLS =
  "border-input flex h-9 w-full rounded-md border bg-background px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalOrders: 0,
    paidOrders: 0,
    pendingOrders: 0,
    failedOrders: 0,
    completedOrders: 0,
    revenueBhd: 0,
  });
  const [meta, setMeta] = useState({ storageMode: "local", paymentMode: "demo" });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [orderFilter, setOrderFilter] = useState("all");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editOrderStatus, setEditOrderStatus] = useState("pending");
  const [editPaymentStatus, setEditPaymentStatus] = useState("pending");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [syncingTap, setSyncingTap] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (paymentFilter !== "all") qs.set("paymentStatus", paymentFilter);
      if (orderFilter !== "all") qs.set("orderStatus", orderFilter);
      if (search.trim()) qs.set("q", search.trim());
      const res = await fetch(`/api/orders?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      const data = await res.json();
      setOrders(data.orders || []);
      setStats(data.stats || stats);
      setMeta({
        storageMode: data.storageMode || "local",
        paymentMode: data.paymentMode || "demo",
      });
    } catch {
      toast.error("Could not load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadOrders, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentFilter, orderFilter, search]);

  const openDetail = (order) => {
    setSelectedOrder(order);
    setEditOrderStatus(order.orderStatus || "pending");
    setEditPaymentStatus(order.payment?.status || "pending");
    setEditNotes(order.adminNotes || "");
  };

  const handleUpdateOrder = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${selectedOrder._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus: editOrderStatus,
          paymentStatus: editPaymentStatus,
          adminNotes: editNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      toast.success(`Updated order ${selectedOrder.orderNumber}`);
      setSelectedOrder(data.order);
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncTap = async () => {
    if (!selectedOrder) return;
    setSyncingTap(true);
    try {
      const qs = new URLSearchParams({ orderNumber: selectedOrder.orderNumber });
      if (selectedOrder.payment?.chargeId) qs.set("tap_id", selectedOrder.payment.chargeId);
      const res = await fetch(`/api/payments/tap/verify?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      setSelectedOrder(data.order);
      setEditOrderStatus(data.order.orderStatus || "pending");
      setEditPaymentStatus(data.order.payment?.status || "pending");
      toast.success(
        `Synced: ${data.order.payment?.gatewayStatus || data.order.payment?.status}`
      );
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSyncingTap(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/orders/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Order deleted");
      if (selectedOrder?._id === deleteTarget._id) setSelectedOrder(null);
      setConfirmOpen(false);
      setDeleteTarget(null);
      loadOrders();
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
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold tracking-tight">Orders & Payments</h2>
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
            Track guest orders, verify Tap GCC charges, shipping, and branch installations.
          </p>
        </div>

        <Button variant="outline" onClick={loadOrders} className="cursor-pointer w-fit">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card className="py-4 gap-1">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">Total</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.totalOrders}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">Paid</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600">
              {stats.paidOrders}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">Pending</CardDescription>
            <CardTitle className="text-2xl font-bold text-amber-600">
              {stats.pendingOrders}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">Failed</CardDescription>
            <CardTitle className="text-2xl font-bold text-rose-600">
              {stats.failedOrders}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">Completed</CardDescription>
            <CardTitle className="text-2xl font-bold text-primary">
              {stats.completedOrders}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-4 gap-1 border-primary/25 bg-primary/5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs text-primary">Revenue</CardDescription>
            <CardTitle className="text-lg font-bold tracking-tight text-foreground">
              {formatMoney(stats.revenueBhd, "BHD")}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, email, phone, charge ID..."
            className="pl-9 bg-background"
          />
        </div>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className={`${SELECT_CLS} sm:w-48`}
        >
          <option value="all">All Payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
        <select
          value={orderFilter}
          onChange={(e) => setOrderFilter(e.target.value)}
          className={`${SELECT_CLS} sm:w-48`}
        >
          <option value="all">All Fulfillment</option>
          {ORDER_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_META[s]?.label || s}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table Card */}
      <Card className="py-0 gap-0 overflow-hidden">
        {loading ? (
          <CardContent className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        ) : orders.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Receipt className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold">No orders yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Guest orders submitted from <code className="rounded bg-muted px-1">/store/checkout</code>{" "}
              will show up here.
            </p>
          </CardContent>
        ) : (
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Fulfillment</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const pMeta =
                  PAYMENT_STATUS_META[order.payment?.status] || PAYMENT_STATUS_META.pending;
                const oMeta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
                return (
                  <TableRow key={order._id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">{order.orderNumber}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{order.customer?.name}</p>
                      <p className="text-xs text-muted-foreground">{order.customer?.email}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {order.items?.[0]?.image && (
                          <img
                            src={order.items[0].image}
                            alt=""
                            className="h-8 w-8 rounded-md border object-cover"
                          />
                        )}
                        <span>
                          {(order.items || []).length} line(s) · {order.fulfillment?.country}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold">
                        {formatMoney(order.pricing?.total, order.currency)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {order.payment?.methodLabel}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={pMeta.lightClassName}>
                        {pMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={oMeta.className}>
                        {oMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 cursor-pointer"
                          onClick={() => openDetail(order)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
                          onClick={() => {
                            setDeleteTarget(order);
                            setConfirmOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Order Detail Sheet */}
      <Sheet open={Boolean(selectedOrder)} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto p-0">
          {selectedOrder && (
            <>
              <SheetHeader className="border-b px-6 py-4">
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <SheetTitle className="font-mono">{selectedOrder.orderNumber}</SheetTitle>
                  {selectedOrder.stockAdjusted && (
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Stock Adjusted
                    </Badge>
                  )}
                </div>
                <SheetDescription className="text-xs">
                  {selectedOrder.customer?.name} · {selectedOrder.customer?.email} ·{" "}
                  {selectedOrder.customer?.phone}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 p-6 text-sm">
                {/* Tap Info */}
                <div className="space-y-2 rounded-lg border bg-muted/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold">
                      <CreditCard className="h-3.5 w-3.5" /> Tap Payments Transaction
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={syncingTap}
                      onClick={handleSyncTap}
                      className="h-7 text-xs cursor-pointer"
                    >
                      {syncingTap ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-3 w-3" />
                      )}
                      Verify with Tap
                    </Button>
                  </div>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p>
                      Method:{" "}
                      <strong className="text-foreground">{selectedOrder.payment?.methodLabel}</strong>{" "}
                      (<span className="uppercase">{selectedOrder.payment?.mode}</span>)
                    </p>
                    <p className="font-mono">Charge ID: {selectedOrder.payment?.chargeId || "—"}</p>
                    <p>
                      Gateway Status:{" "}
                      <strong className="text-foreground">
                        {selectedOrder.payment?.gatewayStatus}
                      </strong>
                      {selectedOrder.payment?.rawSummary?.cardLast4
                        ? ` · •••• ${selectedOrder.payment.rawSummary.cardLast4}`
                        : ""}
                    </p>
                    {selectedOrder.payment?.rawSummary?.gatewayRef && (
                      <p className="font-mono">
                        Gateway Ref: {selectedOrder.payment.rawSummary.gatewayRef}
                      </p>
                    )}
                  </div>
                </div>

                {/* Fulfillment Info */}
                <div className="space-y-2 rounded-lg border bg-muted/40 p-4 text-xs">
                  {selectedOrder.fulfillment?.hasPhysicalItems && (
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span>
                        <strong>Shipping:</strong> {selectedOrder.fulfillment.addressLine},{" "}
                        {selectedOrder.fulfillment.city} ({selectedOrder.fulfillment.country})
                        {selectedOrder.fulfillment.postalCode
                          ? `, ${selectedOrder.fulfillment.postalCode}`
                          : ""}
                      </span>
                    </p>
                  )}
                  {selectedOrder.fulfillment?.hasServiceItems && (
                    <p className="flex items-start gap-2">
                      <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span>
                        <strong>Installation:</strong> {selectedOrder.fulfillment.branchName}
                        {selectedOrder.fulfillment.vehicleDetails
                          ? ` · ${selectedOrder.fulfillment.vehicleDetails}`
                          : ""}
                        {selectedOrder.fulfillment.preferredDate
                          ? ` · ${selectedOrder.fulfillment.preferredDate}`
                          : ""}
                      </span>
                    </p>
                  )}
                  {selectedOrder.fulfillment?.notes && (
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">Customer Note:</strong>{" "}
                      {selectedOrder.fulfillment.notes}
                    </p>
                  )}
                </div>

                {/* Line Items */}
                <div className="overflow-hidden rounded-lg border">
                  <div className="divide-y">
                    {(selectedOrder.items || []).map((item, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 p-3 text-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-10 w-10 shrink-0 rounded-md border object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{item.name}</p>
                            <p className="text-muted-foreground">
                              {item.variantLabel} · {item.fulfillmentMode} × {item.quantity}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-semibold">
                          {formatMoney(item.lineTotalCharged, selectedOrder.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t bg-muted/40 px-3 py-2.5 text-sm font-bold">
                    <span>Total Charged</span>
                    <span>{formatMoney(selectedOrder.pricing?.total, selectedOrder.currency)}</span>
                  </div>
                </div>

                <Separator />

                {/* Status Update Form */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Order Fulfillment Status</Label>
                      <select
                        value={editOrderStatus}
                        onChange={(e) => setEditOrderStatus(e.target.value)}
                        className={SELECT_CLS}
                      >
                        {ORDER_STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {ORDER_STATUS_META[s]?.label || s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Payment Status</Label>
                      <select
                        value={editPaymentStatus}
                        onChange={(e) => setEditPaymentStatus(e.target.value)}
                        className={SELECT_CLS}
                      >
                        {["pending", "paid", "failed", "cancelled", "refunded"].map((s) => (
                          <option key={s} value={s}>
                            {PAYMENT_STATUS_META[s]?.label || s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Internal Admin Notes</Label>
                    <Textarea
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Courier tracking #, installer bay assignment, warranty serial..."
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedOrder(null)}
                      className="cursor-pointer"
                    >
                      Close
                    </Button>
                    <Button
                      disabled={saving}
                      onClick={handleUpdateOrder}
                      className="cursor-pointer"
                    >
                      {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                      Save Update
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete AlertDialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete order?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete order{" "}
              <strong className="text-foreground">{deleteTarget?.orderNumber || ""}</strong>.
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
