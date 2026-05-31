import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = {
  business_id: "",
  branch_id: "",
  title: "",
  category: "general",
  amount: "",
  payment_method: "cash",
  status: "paid",
  expense_date: new Date().toISOString().slice(0, 10),
  vendor_name: "",
  reference: "",
  notes: "",
};

const categories = [
  "all",
  "general",
  "rent",
  "salary",
  "utilities",
  "supplies",
  "delivery",
  "marketing",
  "maintenance",
  "inventory_purchase",
  "commission",
  "tax",
  "other",
];

const statuses = ["all", "paid", "pending", "cancelled"];

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function statusClass(status) {
  if (status === "paid") return "bg-green-50 text-green-700";
  if (status === "pending") return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [categoryTotals, setCategoryTotals] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [branches, setBranches] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingExpense, setEditingExpense] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [expensesResponse, summaryResponse, businessesResponse, branchesResponse] =
        await Promise.all([
          apiRequest("/admin/expenses"),
          apiRequest("/admin/expenses/summary"),
          apiRequest("/admin/businesses").catch(() => ({ data: { data: [] } })),
          apiRequest("/admin/branches").catch(() => ({ data: { data: [] } })),
        ]);

      setExpenses(getPaginatorItems(expensesResponse));
      setSummary(summaryResponse.data.summary);
      setCategoryTotals(summaryResponse.data.category_totals || []);
      setBusinesses(getPaginatorItems(businessesResponse));
      setBranches(getPaginatorItems(branchesResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load expenses.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredExpenses = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return expenses.filter((expense) => {
      const matchesSearch = !keyword
        ? true
        : [
            expense.expense_number,
            expense.title,
            expense.category,
            expense.vendor_name,
            expense.reference,
            expense.notes,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(keyword));

      const matchesCategory =
        categoryFilter === "all" ? true : expense.category === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ? true : expense.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [expenses, search, categoryFilter, statusFilter]);

  function openCreateModal() {
    setEditingExpense(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(expense) {
    setEditingExpense(expense);
    setForm({
      business_id: expense.business_id || "",
      branch_id: expense.branch_id || "",
      title: expense.title || "",
      category: expense.category || "general",
      amount: String(expense.amount || ""),
      payment_method: expense.payment_method || "cash",
      status: expense.status || "paid",
      expense_date: expense.expense_date
        ? String(expense.expense_date).slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      vendor_name: expense.vendor_name || "",
      reference: expense.reference || "",
      notes: expense.notes || "",
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingExpense(null);
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function normalizePayload() {
    return {
      business_id: form.business_id ? Number(form.business_id) : null,
      branch_id: form.branch_id ? Number(form.branch_id) : null,
      title: form.title,
      category: form.category,
      amount: Number(form.amount || 0),
      payment_method: form.payment_method,
      status: form.status,
      expense_date: form.expense_date,
      vendor_name: form.vendor_name || null,
      reference: form.reference || null,
      notes: form.notes || null,
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");

    try {
      const payload = normalizePayload();

      if (editingExpense) {
        await apiRequest(`/admin/expenses/${editingExpense.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/expenses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to save expense.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(expense) {
    const confirmed = window.confirm(`Delete expense "${expense.title}"?`);

    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/admin/expenses/${expense.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to delete expense.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading expenses..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Paid Sales</p>
          <p className="mt-2 text-3xl font-black text-green-700">
            {formatMoney(summary?.paid_sales)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Paid Expenses</p>
          <p className="mt-2 text-3xl font-black text-red-700">
            {formatMoney(summary?.paid_expenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Pending Expenses</p>
          <p className="mt-2 text-3xl font-black text-amber-700">
            {formatMoney(summary?.pending_expenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Net Profit</p>
          <p
            className={[
              "mt-2 text-3xl font-black",
              Number(summary?.net_profit || 0) >= 0
                ? "text-blue-700"
                : "text-red-700",
            ].join(" ")}
          >
            {formatMoney(summary?.net_profit)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  Expenses Management
                </h3>
                <p className="text-sm text-slate-500">
                  Track operating costs and calculate profit/loss.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Range: {summary?.start_date} → {summary?.end_date}
                </p>
              </div>

              <div className="flex flex-col gap-2 lg:flex-row">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Search expense..."
                />

                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category === "all" ? "All Categories" : category}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status === "all" ? "All Status" : status}
                    </option>
                  ))}
                </select>

                <button
                  onClick={openCreateModal}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                >
                  Add Expense
                </button>
              </div>
            </div>
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No expenses found"
                description="Click Add Expense to record rent, salary, utilities, delivery, or other costs."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Expense</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Method</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {filteredExpenses.map((expense) => (
                    <tr key={expense.id}>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-950">
                          {expense.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {expense.expense_number}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {expense.category}
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-950">
                        {formatMoney(expense.amount)}
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {expense.payment_method}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={[
                            "rounded-full px-3 py-1 text-xs font-bold",
                            statusClass(expense.status),
                          ].join(" ")}
                        >
                          {expense.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {String(expense.expense_date).slice(0, 10)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(expense)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(expense)}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h3 className="text-lg font-bold text-slate-950">
              Expense by Category
            </h3>
            <p className="text-sm text-slate-500">
              Current month expense breakdown.
            </p>
          </div>

          {!categoryTotals.length ? (
            <div className="p-5">
              <EmptyState
                title="No category data"
                description="Expense category totals will show here."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {categoryTotals.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between gap-4 p-5"
                >
                  <div>
                    <p className="font-bold text-slate-950">{item.category}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {item.total_count} records
                    </p>
                  </div>

                  <p className="font-black text-red-700">
                    {formatMoney(item.total_amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {editingExpense ? "Edit Expense" : "Add Expense"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Record business cost for profit/loss calculation.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-bold text-slate-700">Title</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Example: Shop rent"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Amount</label>
                <input
                  name="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Category</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  {categories
                    .filter((category) => category !== "all")
                    .map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Payment Method</label>
                <select
                  name="payment_method"
                  value={form.payment_method}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="wallet">Wallet</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Expense Date</label>
                <input
                  name="expense_date"
                  type="date"
                  value={form.expense_date}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Business</label>
                <select
                  name="business_id"
                  value={form.business_id}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="">No business</option>
                  {businesses.map((business) => (
                    <option key={business.id} value={business.id}>
                      {business.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Branch</label>
                <select
                  name="branch_id"
                  value={form.branch_id}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="">No branch</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Vendor Name</label>
                <input
                  name="vendor_name"
                  value={form.vendor_name}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Optional supplier/vendor"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Reference</label>
                <input
                  name="reference"
                  value={form.reference}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Invoice/reference number"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Internal notes"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 md:col-span-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  disabled={isSaving}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isSaving
                    ? "Saving..."
                    : editingExpense
                      ? "Update Expense"
                      : "Create Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}