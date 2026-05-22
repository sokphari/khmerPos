import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const statuses = [
  "pending",
  "accepted",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

const paymentStatuses = ["all", "paid", "unpaid"];

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function statusClass(status) {
  if (status === "completed") {
    return "bg-green-50 text-green-700";
  }

  if (status === "cancelled") {
    return "bg-red-50 text-red-700";
  }

  if (status === "ready") {
    return "bg-blue-50 text-blue-700";
  }

  if (status === "preparing") {
    return "bg-purple-50 text-purple-700";
  }

  return "bg-amber-50 text-amber-700";
}

function paymentClass(status) {
  return status === "paid"
    ? "bg-green-50 text-green-700"
    : "bg-amber-50 text-amber-700";
}

function formatDate(value) {
  if (!value) {
    return "N/A";
  }

  return new Date(value).toLocaleString();
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastLoadedAt, setLastLoadedAt] = useState(null);

  const [statusNote, setStatusNote] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingOrder, setIsLoadingOrder] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState("");

  async function loadOrders({ silent = false } = {}) {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError("");

    try {
      const response = await apiRequest("/admin/pos/orders");
      setOrders(getPaginatorItems(response));
      setLastLoadedAt(new Date());
    } catch (exception) {
      setError(exception.message || "Failed to load orders.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }

  async function openOrder(order) {
    setIsLoadingOrder(true);
    setError("");

    try {
      const response = await apiRequest(`/admin/pos/orders/${order.id}`);
      setSelectedOrder(response.data);
      setStatusNote("");
    } catch (exception) {
      setError(exception.message || "Failed to load order details.");
    } finally {
      setIsLoadingOrder(false);
    }
  }

  async function updateStatus(status) {
    if (!selectedOrder) {
      return;
    }

    setIsUpdatingStatus(true);
    setError("");

    try {
      const response = await apiRequest(
        `/admin/pos/orders/${selectedOrder.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status,
            note: statusNote || `Status changed to ${status}`,
          }),
        }
      );

      setSelectedOrder(response.data);
      setStatusNote("");
      await loadOrders({ silent: true });
    } catch (exception) {
      setError(exception.message || "Failed to update order status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  function closeOrder() {
    setSelectedOrder(null);
    setStatusNote("");
  }

  function printElement(elementId) {
    const element = document.getElementById(elementId);

    if (!element) {
      return;
    }

    const printWindow = window.open("", "_blank", "width=420,height=700");

    printWindow.document.write(`
      <html>
        <head>
          <title>Print</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 16px;
              color: #111827;
            }
            h1, h2, h3, p {
              margin: 0;
            }
            .center {
              text-align: center;
            }
            .muted {
              color: #64748b;
              font-size: 12px;
            }
            .row {
              display: flex;
              justify-content: space-between;
              gap: 12px;
              margin: 6px 0;
              font-size: 13px;
            }
            .line {
              border-top: 1px dashed #94a3b8;
              margin: 12px 0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
              font-size: 13px;
            }
            th, td {
              text-align: left;
              padding: 6px 0;
              border-bottom: 1px solid #e5e7eb;
            }
            .right {
              text-align: right;
            }
            @media print {
              button {
                display: none;
              }
            }
          </style>
        </head>
        <body>${element.innerHTML}</body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (!autoRefresh) {
      return;
    }

    const intervalId = window.setInterval(() => {
      loadOrders({ silent: true });
    }, 15000);

    return () => window.clearInterval(intervalId);
  }, [autoRefresh]);

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch = !keyword
        ? true
        : [
            order.order_number,
            order.order_type,
            order.status,
            order.payment_status,
            order.customer_name,
            order.customer_phone,
            order.table_label,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === "all" ? true : order.status === statusFilter;

      const matchesPayment =
        paymentFilter === "all"
          ? true
          : order.payment_status === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const summary = useMemo(() => {
    const totalOrders = orders.length;
    const paidOrders = orders.filter((order) => order.payment_status === "paid");
    const unpaidOrders = orders.filter((order) => order.payment_status !== "paid");

    const totalSales = paidOrders.reduce(
      (sum, order) => sum + Number(order.grand_total || 0),
      0
    );

    return {
      totalOrders,
      paidOrders: paidOrders.length,
      unpaidOrders: unpaidOrders.length,
      totalSales,
    };
  }, [orders]);

  if (isLoading) {
    return <LoadingCard message="Loading orders..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={() => loadOrders()} /> : null}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total Orders</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary.totalOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Paid Orders</p>
          <p className="mt-2 text-3xl font-black text-green-700">
            {summary.paidOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Unpaid Orders</p>
          <p className="mt-2 text-3xl font-black text-amber-700">
            {summary.unpaidOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Paid Sales</p>
          <p className="mt-2 text-3xl font-black text-blue-700">
            {formatMoney(summary.totalSales)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950">Order Loading</h3>
              <p className="text-sm text-slate-500">
                Load, search, filter, refresh, and manage POS orders.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Last loaded: {lastLoadedAt ? lastLoadedAt.toLocaleTimeString() : "N/A"}
                {isRefreshing ? " • refreshing..." : ""}
              </p>
            </div>

            <div className="flex flex-col gap-2 lg:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                placeholder="Search order..."
              />

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                <option value="all">All Status</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <select
                value={paymentFilter}
                onChange={(event) => setPaymentFilter(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                {paymentStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status === "all" ? "All Payments" : status}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setAutoRefresh((current) => !current)}
                className={[
                  "rounded-xl px-5 py-2.5 text-sm font-bold",
                  autoRefresh
                    ? "bg-green-50 text-green-700"
                    : "border border-slate-200 text-slate-700 hover:bg-slate-50",
                ].join(" ")}
              >
                Auto Refresh {autoRefresh ? "On" : "Off"}
              </button>

              <button
                onClick={() => loadOrders({ silent: true })}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No orders found"
              description="Create POS orders first or change your filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Created</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">
                        {order.order_number}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {order.branch?.name || "No branch"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {order.order_type}
                      {order.table_label ? ` • ${order.table_label}` : ""}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {order.customer_name || "Walk-in"}
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-950">
                      {order.items?.length || 0}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {formatMoney(order.grand_total)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          paymentClass(order.payment_status),
                        ].join(" ")}
                      >
                        {order.payment_status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          statusClass(order.status),
                        ].join(" ")}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {formatDate(order.created_at)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => openOrder(order)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        {isLoadingOrder ? "Loading..." : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-5xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {selectedOrder.order_number}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedOrder.order_type} • {selectedOrder.status} •{" "}
                  {selectedOrder.payment_status}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => printElement("receipt-print-area")}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                >
                  Print Receipt
                </button>

                <button
                  onClick={() => printElement("kot-print-area")}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Print KOT
                </button>

                <button
                  onClick={closeOrder}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>

            {isLoadingOrder ? (
              <div className="mt-5">
                <LoadingCard message="Loading order detail..." />
              </div>
            ) : (
              <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
                <div>
                  <div className="rounded-2xl border border-slate-200">
                    <div className="border-b border-slate-200 p-4">
                      <h4 className="font-black text-slate-950">Order Items</h4>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[600px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Product</th>
                            <th className="px-4 py-3">Qty</th>
                            <th className="px-4 py-3">Price</th>
                            <th className="px-4 py-3 text-right">Subtotal</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-200">
                          {selectedOrder.items?.map((item) => (
                            <tr key={item.id}>
                              <td className="px-4 py-3 font-bold text-slate-950">
                                {item.product_name}
                                <p className="text-xs font-normal text-slate-500">
                                  {item.product_sku || "No SKU"}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-slate-500">
                                {Number(item.quantity || 0).toFixed(3)}
                              </td>
                              <td className="px-4 py-3 text-slate-500">
                                {formatMoney(item.unit_price)}
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-slate-950">
                                {formatMoney(item.subtotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="mt-5 rounded-2xl border border-slate-200">
                    <div className="border-b border-slate-200 p-4">
                      <h4 className="font-black text-slate-950">
                        Status History
                      </h4>
                    </div>

                    <div className="divide-y divide-slate-200">
                      {selectedOrder.status_histories?.length ? (
                        selectedOrder.status_histories.map((history) => (
                          <div key={history.id} className="p-4">
                            <p className="text-sm font-bold text-slate-950">
                              {history.from_status || "new"} → {history.to_status}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {history.note || "No note"}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-sm text-slate-500">
                          No status history.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <aside className="space-y-5">
                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-black text-slate-950">Summary</h4>

                    <div className="mt-4 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Subtotal</span>
                        <span className="font-bold text-slate-950">
                          {formatMoney(selectedOrder.subtotal)}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-slate-500">Tax</span>
                        <span className="font-bold text-slate-950">
                          {formatMoney(selectedOrder.tax_total)}
                        </span>
                      </div>

                      <div className="flex justify-between text-lg">
                        <span className="font-black text-slate-950">Total</span>
                        <span className="font-black text-blue-700">
                          {formatMoney(selectedOrder.grand_total)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-black text-slate-950">Update Status</h4>

                    <textarea
                      value={statusNote}
                      onChange={(event) => setStatusNote(event.target.value)}
                      className="mt-4 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                      placeholder="Optional status note"
                    />

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {statuses.map((status) => (
                        <button
                          key={status}
                          onClick={() => updateStatus(status)}
                          disabled={
                            isUpdatingStatus || selectedOrder.status === status
                          }
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </aside>
              </div>
            )}

            <div className="hidden">
              <div id="receipt-print-area">
                <div className="center">
                  <h2>KhmerPOS</h2>
                  <p className="muted">Official Receipt</p>
                </div>

                <div className="line"></div>

                <div className="row">
                  <span>Order</span>
                  <strong>{selectedOrder.order_number}</strong>
                </div>
                <div className="row">
                  <span>Type</span>
                  <strong>{selectedOrder.order_type}</strong>
                </div>
                <div className="row">
                  <span>Table</span>
                  <strong>{selectedOrder.table_label || "-"}</strong>
                </div>
                <div className="row">
                  <span>Payment</span>
                  <strong>{selectedOrder.payment_status}</strong>
                </div>

                <div className="line"></div>

                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="right">Qty</th>
                      <th className="right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items?.map((item) => (
                      <tr key={item.id}>
                        <td>{item.product_name}</td>
                        <td className="right">
                          {Number(item.quantity || 0).toFixed(0)}
                        </td>
                        <td className="right">{formatMoney(item.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="line"></div>

                <div className="row">
                  <span>Subtotal</span>
                  <strong>{formatMoney(selectedOrder.subtotal)}</strong>
                </div>
                <div className="row">
                  <span>Tax</span>
                  <strong>{formatMoney(selectedOrder.tax_total)}</strong>
                </div>
                <div className="row">
                  <span>Total</span>
                  <strong>{formatMoney(selectedOrder.grand_total)}</strong>
                </div>

                <div className="line"></div>

                <p className="center muted">Thank you for your order.</p>
              </div>

              <div id="kot-print-area">
                <div className="center">
                  <h2>KITCHEN ORDER TICKET</h2>
                  <p className="muted">{selectedOrder.order_number}</p>
                </div>

                <div className="line"></div>

                <div className="row">
                  <span>Type</span>
                  <strong>{selectedOrder.order_type}</strong>
                </div>
                <div className="row">
                  <span>Table</span>
                  <strong>{selectedOrder.table_label || "-"}</strong>
                </div>

                <div className="line"></div>

                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="right">Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items?.map((item) => (
                      <tr key={item.id}>
                        <td>{item.product_name}</td>
                        <td className="right">
                          {Number(item.quantity || 0).toFixed(0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="line"></div>

                <p className="center muted">Send to kitchen</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}