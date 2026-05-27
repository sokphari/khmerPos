import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = {
  business_id: "",
  branch_id: "",
  store_name: "",
  owner_name: "",
  slug: "",
  phone: "",
  email: "",
  store_type: "restaurant",
  commission_rate: "10",
  status: "pending",
  address: "",
  logo_url: "",
  cover_url: "",
  notes: "",
};

const statuses = ["all", "pending", "approved", "rejected", "suspended"];
const storeTypes = ["all", "restaurant", "grocery", "pharmacy", "retail", "dark_store", "service"];

function slugify(value) {
  return value
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function statusClass(status) {
  if (status === "approved") return "bg-green-50 text-green-700";
  if (status === "rejected") return "bg-red-50 text-red-700";
  if (status === "suspended") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

export default function VendorsPage() {
  const [vendors, setVendors] = useState([]);
  const [summary, setSummary] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [branches, setBranches] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingVendor, setEditingVendor] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [vendorsResponse, summaryResponse, businessesResponse, branchesResponse] =
        await Promise.all([
          apiRequest("/admin/vendors"),
          apiRequest("/admin/vendors/summary"),
          apiRequest("/admin/businesses"),
          apiRequest("/admin/branches"),
        ]);

      setVendors(getPaginatorItems(vendorsResponse));
      setSummary(summaryResponse.data.summary);
      setBusinesses(getPaginatorItems(businessesResponse));
      setBranches(getPaginatorItems(branchesResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load vendors.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredVendors = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return vendors.filter((vendor) => {
      const matchesSearch = !keyword
        ? true
        : [
            vendor.store_name,
            vendor.owner_name,
            vendor.slug,
            vendor.phone,
            vendor.email,
            vendor.business?.name,
            vendor.branch?.name,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === "all" ? true : vendor.status === statusFilter;

      const matchesType =
        typeFilter === "all" ? true : vendor.store_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [vendors, search, statusFilter, typeFilter]);

  function openCreateModal() {
    setEditingVendor(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(vendor) {
    setEditingVendor(vendor);
    setForm({
      business_id: vendor.business_id || "",
      branch_id: vendor.branch_id || "",
      store_name: vendor.store_name || "",
      owner_name: vendor.owner_name || "",
      slug: vendor.slug || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      store_type: vendor.store_type || "restaurant",
      commission_rate: String(vendor.commission_rate ?? 10),
      status: vendor.status || "pending",
      address: vendor.address || "",
      logo_url: vendor.logo_url || "",
      cover_url: vendor.cover_url || "",
      notes: vendor.notes || "",
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingVendor(null);
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => {
      if (name === "store_name" && !editingVendor) {
        return {
          ...current,
          store_name: value,
          slug: slugify(value),
        };
      }

      return {
        ...current,
        [name]: value,
      };
    });
  }

  function normalizePayload() {
    return {
      business_id: form.business_id ? Number(form.business_id) : null,
      branch_id: form.branch_id ? Number(form.branch_id) : null,
      store_name: form.store_name,
      owner_name: form.owner_name || null,
      slug: form.slug || slugify(form.store_name),
      phone: form.phone || null,
      email: form.email || null,
      store_type: form.store_type,
      commission_rate: Number(form.commission_rate || 0),
      status: form.status,
      address: form.address || null,
      logo_url: form.logo_url || null,
      cover_url: form.cover_url || null,
      notes: form.notes || null,
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");

    try {
      const payload = normalizePayload();

      if (editingVendor) {
        await apiRequest(`/admin/vendors/${editingVendor.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/vendors", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to save vendor.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(vendor) {
    const confirmed = window.confirm(`Delete vendor "${vendor.store_name}"?`);

    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/admin/vendors/${vendor.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to delete vendor.");
    }
  }

  async function handleVendorAction(vendor, action) {
    let body = {};

    if (action === "reject" || action === "suspend") {
      const reason = window.prompt(`Reason for ${action}?`) || "";
      body = { reason };
    }

    setIsActionLoading(true);
    setError("");

    try {
      await apiRequest(`/admin/vendors/${vendor.id}/${action}`, {
        method: "POST",
        body: JSON.stringify(body),
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || `Failed to ${action} vendor.`);
    } finally {
      setIsActionLoading(false);
    }
  }

  async function openVendor(vendor) {
    setError("");

    try {
      const response = await apiRequest(`/admin/vendors/${vendor.id}`);
      setSelectedVendor(response.data);
    } catch (exception) {
      setError(exception.message || "Failed to load vendor.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading vendors..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total Vendors</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary?.total_vendors ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Pending</p>
          <p className="mt-2 text-3xl font-black text-amber-700">
            {summary?.pending_vendors ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Approved</p>
          <p className="mt-2 text-3xl font-black text-green-700">
            {summary?.approved_vendors ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Suspended</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary?.suspended_vendors ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950">
                Vendor / Store Management
              </h3>
              <p className="text-sm text-slate-500">
                Manage restaurants, groceries, pharmacies, dark stores, and marketplace vendors.
              </p>
            </div>

            <div className="flex flex-col gap-2 lg:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                placeholder="Search vendor..."
              />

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

              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                {storeTypes.map((type) => (
                  <option key={type} value={type}>
                    {type === "all" ? "All Types" : type}
                  </option>
                ))}
              </select>

              <button
                onClick={loadData}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Refresh
              </button>

              <button
                onClick={openCreateModal}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Add Vendor
              </button>
            </div>
          </div>
        </div>

        {filteredVendors.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No vendors found"
              description="Click Add Vendor to create your first marketplace store."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Vendor</th>
                  <th className="px-5 py-4">Owner</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Commission</th>
                  <th className="px-5 py-4">Business</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredVendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-400">
                          {vendor.logo_url ? (
                            <img
                              src={vendor.logo_url}
                              alt={vendor.store_name}
                              className="h-full w-full rounded-xl object-cover"
                            />
                          ) : (
                            "LOGO"
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-950">
                            {vendor.store_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            /{vendor.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      <p>{vendor.owner_name || "N/A"}</p>
                      <p className="text-xs">{vendor.phone || "No phone"}</p>
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-950">
                      {vendor.store_type}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {Number(vendor.commission_rate || 0).toFixed(2)}%
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      <p>{vendor.business?.name || "No business"}</p>
                      <p className="text-xs">{vendor.branch?.name || "No branch"}</p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          statusClass(vendor.status),
                        ].join(" ")}
                      >
                        {vendor.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => openVendor(vendor)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          View
                        </button>

                        <button
                          onClick={() => openEditModal(vendor)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>

                        {vendor.status !== "approved" ? (
                          <button
                            onClick={() => handleVendorAction(vendor, "approve")}
                            disabled={isActionLoading}
                            className="rounded-lg border border-green-200 px-3 py-2 text-xs font-bold text-green-700 hover:bg-green-50"
                          >
                            Approve
                          </button>
                        ) : null}

                        {vendor.status !== "rejected" ? (
                          <button
                            onClick={() => handleVendorAction(vendor, "reject")}
                            disabled={isActionLoading}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            Reject
                          </button>
                        ) : null}

                        {vendor.status !== "suspended" ? (
                          <button
                            onClick={() => handleVendorAction(vendor, "suspend")}
                            disabled={isActionLoading}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Suspend
                          </button>
                        ) : null}

                        <button
                          onClick={() => handleDelete(vendor)}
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
          <div className="my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {editingVendor ? "Edit Vendor" : "Add Vendor"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Vendors represent restaurants, stores, pharmacies, or future marketplace sellers.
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
                <label className="text-sm font-bold text-slate-700">Store Name</label>
                <input
                  name="store_name"
                  value={form.store_name}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Example: Fresh Mart"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Slug</label>
                <input
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="fresh-mart"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Owner Name</label>
                <input
                  name="owner_name"
                  value={form.owner_name}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Owner name"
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
                  placeholder="vendor@example.com"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Store Type</label>
                <select
                  name="store_type"
                  value={form.store_type}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="restaurant">Restaurant</option>
                  <option value="grocery">Grocery</option>
                  <option value="pharmacy">Pharmacy</option>
                  <option value="retail">Retail</option>
                  <option value="dark_store">Dark Store</option>
                  <option value="service">Service</option>
                </select>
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
                <label className="text-sm font-bold text-slate-700">Commission %</label>
                <input
                  name="commission_rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.commission_rate}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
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
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Logo URL</label>
                <input
                  name="logo_url"
                  value={form.logo_url}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Cover URL</label>
                <input
                  name="cover_url"
                  value={form.cover_url}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="https://..."
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Address</label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Store address"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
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
                    : editingVendor
                      ? "Update Vendor"
                      : "Create Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {selectedVendor ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {selectedVendor.store_name}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedVendor.store_type} • {selectedVendor.status}
                </p>
              </div>

              <button
                onClick={() => setSelectedVendor(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-4 text-sm md:grid-cols-2">
              <div>
                <p className="text-slate-500">Owner</p>
                <p className="font-bold text-slate-950">
                  {selectedVendor.owner_name || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Phone</p>
                <p className="font-bold text-slate-950">
                  {selectedVendor.phone || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Email</p>
                <p className="font-bold text-slate-950">
                  {selectedVendor.email || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Commission</p>
                <p className="font-bold text-slate-950">
                  {Number(selectedVendor.commission_rate || 0).toFixed(2)}%
                </p>
              </div>

              <div>
                <p className="text-slate-500">Business</p>
                <p className="font-bold text-slate-950">
                  {selectedVendor.business?.name || "No business"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Branch</p>
                <p className="font-bold text-slate-950">
                  {selectedVendor.branch?.name || "No branch"}
                </p>
              </div>

              <div className="md:col-span-2">
                <p className="text-slate-500">Address</p>
                <p className="font-bold text-slate-950">
                  {selectedVendor.address || "No address"}
                </p>
              </div>

              <div className="md:col-span-2">
                <p className="text-slate-500">Notes</p>
                <p className="font-bold text-slate-950">
                  {selectedVendor.notes || "No notes"}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-slate-200 p-5">
              <h4 className="font-black text-slate-950">Vendor Documents</h4>

              {selectedVendor.documents?.length ? (
                <div className="mt-4 divide-y divide-slate-200">
                  {selectedVendor.documents.map((document) => (
                    <div key={document.id} className="py-3">
                      <p className="font-bold text-slate-950">
                        {document.document_type}
                      </p>
                      <p className="text-sm text-slate-500">
                        {document.status} • {document.file_url}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  No documents uploaded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}