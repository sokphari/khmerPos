import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = {
  business_id: "",
  name: "",
  city: "",
  phone: "",
  address: "",
  status: "active",
};

export default function BranchesPage() {
  const [branches, setBranches] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingBranch, setEditingBranch] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [branchesResponse, businessesResponse] = await Promise.all([
        apiRequest("/admin/branches"),
        apiRequest("/admin/businesses"),
      ]);

      setBranches(getPaginatorItems(branchesResponse));
      setBusinesses(getPaginatorItems(businessesResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load branches.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredBranches = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return branches;
    }

    return branches.filter((branch) =>
      [branch.name, branch.city, branch.phone, branch.business?.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword))
    );
  }, [branches, search]);

  function openCreateModal() {
    setEditingBranch(null);
    setForm({
      ...emptyForm,
      business_id: businesses[0]?.id || "",
    });
    setIsModalOpen(true);
  }

  function openEditModal(branch) {
    setEditingBranch(branch);
    setForm({
      business_id: branch.business_id || "",
      name: branch.name || "",
      city: branch.city || "",
      phone: branch.phone || "",
      address: branch.address || "",
      status: branch.status || "active",
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingBranch(null);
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

  function normalizePayload() {
    return {
      business_id: Number(form.business_id),
      name: form.name,
      city: form.city || null,
      phone: form.phone || null,
      address: form.address || null,
      status: form.status,
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");

    try {
      const payload = normalizePayload();

      if (editingBranch) {
        await apiRequest(`/admin/branches/${editingBranch.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/branches", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to save branch.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(branch) {
    const confirmed = window.confirm(`Delete branch "${branch.name}"?`);

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await apiRequest(`/admin/branches/${branch.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to delete branch.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading branches..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Branches</h3>
            <p className="text-sm text-slate-500">
              Manage physical restaurant branches, stores, and operating locations.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              placeholder="Search branch..."
            />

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
              Add Branch
            </button>
          </div>
        </div>

        {businesses.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Create a business first"
              description="Branches must belong to a business. Go to Businesses and create one first."
            />
          </div>
        ) : filteredBranches.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No branches found"
              description="Click Add Branch to create your first operating branch."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Branch</th>
                  <th className="px-5 py-4">Business</th>
                  <th className="px-5 py-4">City</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredBranches.map((branch) => (
                  <tr key={branch.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">{branch.name}</p>
                      <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                        {branch.address || "No address"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {branch.business?.name || "No business"}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {branch.city || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {branch.phone || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          branch.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600",
                        ].join(" ")}
                      >
                        {branch.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(branch)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(branch)}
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
                  {editingBranch ? "Edit Branch" : "Add Branch"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Branches are used for POS, inventory, orders, and delivery operations.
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
                <label className="text-sm font-bold text-slate-700">Business</label>
                <select
                  name="business_id"
                  value={form.business_id}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="">Select business</option>
                  {businesses.map((business) => (
                    <option key={business.id} value={business.id}>
                      {business.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">
                  Branch Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Example: Main Branch"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">City</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Example: Phnom Penh"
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
                  placeholder="Branch address"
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
                    : editingBranch
                      ? "Update Branch"
                      : "Create Branch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}