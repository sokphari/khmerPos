import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  status: "active",
};

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) return "N/A";
  return new Date(value).toLocaleString();
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingCustomer, setIsLoadingCustomer] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadCustomers() {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiRequest("/admin/customers");
      setCustomers(getPaginatorItems(response));
    } catch (exception) {
      setError(exception.message || "Failed to load customers.");
    } finally {
      setIsLoading(false);
    }
  }

  async function openCustomer(customer) {
    setIsLoadingCustomer(true);
    setError("");

    try {
      const response = await apiRequest(`/admin/customers/${customer.id}`);
      setSelectedCustomer(response.data);
    } catch (exception) {
      setError(exception.message || "Failed to load customer.");
    } finally {
      setIsLoadingCustomer(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return customers;

    return customers.filter((customer) =>
      [customer.name, customer.phone, customer.email]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword))
    );
  }, [customers, search]);

  function openCreateModal() {
    setEditingCustomer(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(customer) {
    setEditingCustomer(customer);
    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      status: customer.status || "active",
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingCustomer(null);
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");

    try {
      const payload = {
        name: form.name || null,
        phone: form.phone || null,
        email: form.email || null,
        address: form.address || null,
        status: form.status,
      };

      if (editingCustomer) {
        await apiRequest(`/admin/customers/${editingCustomer.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/customers", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadCustomers();
    } catch (exception) {
      setError(exception.message || "Failed to save customer.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(customer) {
    const confirmed = window.confirm(`Delete customer "${customer.name || customer.phone}"?`);

    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/admin/customers/${customer.id}`, {
        method: "DELETE",
      });

      await loadCustomers();
    } catch (exception) {
      setError(exception.message || "Failed to delete customer.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading customers..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadCustomers} /> : null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Customers</h3>
            <p className="text-sm text-slate-500">
              Manage customer profiles, order history, loyalty points, and total spend.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              placeholder="Search customer..."
            />

            <button
              onClick={loadCustomers}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Refresh
            </button>

            <button
              onClick={openCreateModal}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              Add Customer
            </button>
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No customers found"
              description="Create a customer manually or create POS orders with customer phone."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Orders</th>
                  <th className="px-5 py-4">Total Spent</th>
                  <th className="px-5 py-4">Points</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">
                        {customer.name || "Walk-in Customer"}
                      </p>
                      <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                        {customer.address || "No address"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {customer.phone || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {customer.email || "N/A"}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {customer.total_orders ?? customer.orders_count ?? 0}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {formatMoney(customer.total_spent)}
                    </td>

                    <td className="px-5 py-4 font-bold text-blue-700">
                      {customer.loyalty_points || 0}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          customer.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600",
                        ].join(" ")}
                      >
                        {customer.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openCustomer(customer)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          View
                        </button>
                        <button
                          onClick={() => openEditModal(customer)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(customer)}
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

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {editingCustomer ? "Edit Customer" : "Add Customer"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Customer profile for POS and future ecommerce orders.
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
                <label className="text-sm font-bold text-slate-700">Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Customer name"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Phone</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="+855..."
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Email</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="customer@example.com"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Address</label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Customer address"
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
                    : editingCustomer
                      ? "Update Customer"
                      : "Create Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {selectedCustomer ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {selectedCustomer.name || "Walk-in Customer"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedCustomer.phone || "No phone"} •{" "}
                  {formatMoney(selectedCustomer.total_spent)}
                </p>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            {isLoadingCustomer ? (
              <div className="mt-5">
                <LoadingCard message="Loading customer..." />
              </div>
            ) : (
              <div className="mt-6">
                <h4 className="font-black text-slate-950">Order History</h4>

                {selectedCustomer.orders?.length ? (
                  <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full min-w-[700px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-4">Order</th>
                          <th className="px-5 py-4">Type</th>
                          <th className="px-5 py-4">Status</th>
                          <th className="px-5 py-4">Payment</th>
                          <th className="px-5 py-4">Total</th>
                          <th className="px-5 py-4">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {selectedCustomer.orders.map((order) => (
                          <tr key={order.id}>
                            <td className="px-5 py-4 font-bold text-slate-950">
                              {order.order_number}
                            </td>
                            <td className="px-5 py-4 text-slate-500">
                              {order.order_type}
                            </td>
                            <td className="px-5 py-4 text-slate-500">
                              {order.status}
                            </td>
                            <td className="px-5 py-4 text-slate-500">
                              {order.payment_status}
                            </td>
                            <td className="px-5 py-4 font-bold text-slate-950">
                              {formatMoney(order.grand_total)}
                            </td>
                            <td className="px-5 py-4 text-slate-500">
                              {formatDate(order.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-4">
                    <EmptyState
                      title="No order history"
                      description="Orders will appear here when this customer places POS orders."
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}