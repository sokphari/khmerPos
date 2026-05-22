import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = {
  name: "",
  slug: "",
  phone: "",
  email: "",
  address: "",
  status: "active",
};

function slugify(value) {
  return value
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export default function BusinessesPage() {
  const [businesses, setBusinesses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingBusiness, setEditingBusiness] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiRequest("/admin/businesses");
      setBusinesses(getPaginatorItems(response));
    } catch (exception) {
      setError(exception.message || "Failed to load businesses.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredBusinesses = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return businesses;
    }

    return businesses.filter((business) =>
      [business.name, business.slug, business.phone, business.email]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword))
    );
  }, [businesses, search]);

  function openCreateModal() {
    setEditingBusiness(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(business) {
    setEditingBusiness(business);
    setForm({
      name: business.name || "",
      slug: business.slug || "",
      phone: business.phone || "",
      email: business.email || "",
      address: business.address || "",
      status: business.status || "active",
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingBusiness(null);
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => {
      if (name === "name" && !editingBusiness) {
        return {
          ...current,
          name: value,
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
      name: form.name,
      slug: form.slug || slugify(form.name),
      phone: form.phone || null,
      email: form.email || null,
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

      if (editingBusiness) {
        await apiRequest(`/admin/businesses/${editingBusiness.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/businesses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to save business.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(business) {
    const confirmed = window.confirm(`Delete business "${business.name}"?`);

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await apiRequest(`/admin/businesses/${business.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to delete business.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading businesses..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Businesses</h3>
            <p className="text-sm text-slate-500">
              Manage restaurant companies, store owners, and future SaaS tenants.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              placeholder="Search business..."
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
              Add Business
            </button>
          </div>
        </div>

        {filteredBusinesses.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No businesses found"
              description="Create your first business before adding branches and products."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Business</th>
                  <th className="px-5 py-4">Slug</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredBusinesses.map((business) => (
                  <tr key={business.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">{business.name}</p>
                      <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                        {business.address || "No address"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">{business.slug}</td>
                    <td className="px-5 py-4 text-slate-500">
                      {business.phone || "N/A"}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {business.email || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          business.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600",
                        ].join(" ")}
                      >
                        {business.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(business)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(business)}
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
                  {editingBusiness ? "Edit Business" : "Add Business"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Businesses are the top-level owner for branches, products, and orders.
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
                <label className="text-sm font-bold text-slate-700">
                  Business Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Example: KhmerPOS Demo Restaurant"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Slug</label>
                <input
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="khmerpos-demo"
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
                  placeholder="business@example.com"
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
                  placeholder="Business address"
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
                    : editingBusiness
                      ? "Update Business"
                      : "Create Business"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}