import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const paymentMethods = ["all", "cash", "card", "bakong_qr", "wallet"];
const paymentStatuses = ["all", "paid", "pending", "failed", "refunded"];

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) return "N/A";
  return new Date(value).toLocaleString();
}

function statusClass(status) {
  if (status === "paid") return "bg-green-50 text-green-700";
  if (status === "refunded") return "bg-blue-50 text-blue-700";
  if (status === "failed") return "bg-red-50 text-red-700";
  return "bg-amber-50 text-amber-700";
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    total_payments: 0,
    paid_amount: 0,
    refunded_amount: 0,
    net_amount: 0,
  });

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingPayment, setIsLoadingPayment] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState("");

  async function loadPayments() {
    setIsLoading(true);
    setError("");

    try {
      const summaryResponse = await apiRequest("/admin/payments/summary");
      setSummary(summaryResponse?.data?.summary || {
        total_payments: 0,
        paid_amount: 0,
        refunded_amount: 0,
        net_amount: 0,
      });

      const paymentsResponse = await apiRequest("/admin/payments");
      setPayments(getPaginatorItems(paymentsResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load payments.");
    } finally {
      setIsLoading(false);
    }
  }

  async function openPayment(payment) {
    setIsLoadingPayment(true);
    setError("");

    try {
      const response = await apiRequest(`/admin/payments/${payment.id}`);
      setSelectedPayment(response.data);
    } catch (exception) {
      setError(exception.message || "Failed to load payment.");
    } finally {
      setIsLoadingPayment(false);
    }
  }

  async function updatePaymentStatus(status) {
    if (!selectedPayment) return;

    const confirmed = window.confirm(`Change payment status to "${status}"?`);
    if (!confirmed) return;

    setIsUpdatingStatus(true);
    setError("");

    try {
      const response = await apiRequest(
        `/admin/payments/${selectedPayment.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setSelectedPayment(response.data);
      await loadPayments();
    } catch (exception) {
      setError(exception.message || "Failed to update payment status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  const filteredPayments = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const order = payment.order;

      const matchesSearch = !keyword
        ? true
        : [
            payment.reference,
            payment.payment_method,
            payment.status,
            order?.order_number,
            order?.customer_name,
            order?.customer_phone,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(keyword));

      const matchesMethod =
        methodFilter === "all" ? true : payment.payment_method === methodFilter;

      const matchesStatus =
        statusFilter === "all" ? true : payment.status === statusFilter;

      return matchesSearch && matchesMethod && matchesStatus;
    });
  }, [payments, search, methodFilter, statusFilter]);

  useEffect(() => {
    let isMounted = true;

    async function boot() {
      setIsLoading(true);
      setError("");

      try {
        const summaryResponse = await apiRequest("/admin/payments/summary");
        const paymentsResponse = await apiRequest("/admin/payments");

        if (!isMounted) return;

        setSummary(summaryResponse?.data?.summary || {
          total_payments: 0,
          paid_amount: 0,
          refunded_amount: 0,
          net_amount: 0,
        });

        setPayments(getPaginatorItems(paymentsResponse));
      } catch (exception) {
        if (!isMounted) return;
        setError(exception.message || "Failed to load payments.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    boot();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <LoadingCard message="Loading payments..." />
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-700">
          If this stays more than 10 seconds, the API request is hanging. The page will now show timeout error automatically.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadPayments} /> : null}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total Payments</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary.total_payments ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Paid Amount</p>
          <p className="mt-2 text-3xl font-black text-green-700">
            {formatMoney(summary.paid_amount)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Refunded</p>
          <p className="mt-2 text-3xl font-black text-blue-700">
            {formatMoney(summary.refunded_amount)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Net Amount</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {formatMoney(summary.net_amount)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950">
                Payment Transactions
              </h3>
              <p className="text-sm text-slate-500">
                Real cash, card, wallet, and Bakong QR payment records.
              </p>
            </div>

            <div className="flex flex-col gap-2 lg:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                placeholder="Search payment..."
              />

              <select
                value={methodFilter}
                onChange={(event) => setMethodFilter(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                {paymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {method === "all" ? "All Methods" : method}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                {paymentStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status === "all" ? "All Status" : status}
                  </option>
                ))}
              </select>

              <button
                onClick={loadPayments}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No payments found"
              description="Create paid POS orders first, then payments will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Reference</th>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Method</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Paid At</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">
                        {payment.reference || "No reference"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        ID: {payment.id}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {payment.order?.order_number || "No order"}
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-950">
                      {payment.payment_method}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {formatMoney(payment.amount)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          statusClass(payment.status),
                        ].join(" ")}
                      >
                        {payment.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {formatDate(payment.paid_at)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => openPayment(payment)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        {isLoadingPayment ? "Loading..." : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedPayment ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  Payment #{selectedPayment.id}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedPayment.payment_method} •{" "}
                  {formatMoney(selectedPayment.amount)} • {selectedPayment.status}
                </p>
              </div>

              <button
                onClick={() => setSelectedPayment(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 p-5">
                  <h4 className="font-black text-slate-950">Payment Details</h4>

                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-slate-500">Reference</p>
                      <p className="font-bold text-slate-950">
                        {selectedPayment.reference || "No reference"}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Method</p>
                      <p className="font-bold text-slate-950">
                        {selectedPayment.payment_method}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Amount</p>
                      <p className="font-bold text-slate-950">
                        {formatMoney(selectedPayment.amount)}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Status</p>
                      <span
                        className={[
                          "mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold",
                          statusClass(selectedPayment.status),
                        ].join(" ")}
                      >
                        {selectedPayment.status}
                      </span>
                    </div>

                    <div>
                      <p className="text-slate-500">Paid At</p>
                      <p className="font-bold text-slate-950">
                        {formatDate(selectedPayment.paid_at)}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Created By</p>
                      <p className="font-bold text-slate-950">
                        {selectedPayment.creator?.name || "System"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-5">
                  <h4 className="font-black text-slate-950">Linked Order</h4>

                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-slate-500">Order Number</p>
                      <p className="font-bold text-slate-950">
                        {selectedPayment.order?.order_number || "No order"}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Order Total</p>
                      <p className="font-bold text-slate-950">
                        {formatMoney(selectedPayment.order?.grand_total)}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Order Type</p>
                      <p className="font-bold text-slate-950">
                        {selectedPayment.order?.order_type || "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Order Status</p>
                      <p className="font-bold text-slate-950">
                        {selectedPayment.order?.status || "N/A"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <aside className="rounded-2xl border border-slate-200 p-5">
                <h4 className="font-black text-slate-950">Update Status</h4>
                <p className="mt-2 text-sm text-slate-500">
                  Use carefully. This updates linked order payment status.
                </p>

                <div className="mt-5 grid gap-2">
                  {["paid", "pending", "failed", "refunded"].map((status) => (
                    <button
                      key={status}
                      onClick={() => updatePaymentStatus(status)}
                      disabled={
                        isUpdatingStatus || selectedPayment.status === status
                      }
                      className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      Mark as {status}
                    </button>
                  ))}
                </div>
              </aside>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}