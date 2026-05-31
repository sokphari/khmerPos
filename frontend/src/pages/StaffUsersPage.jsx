import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "cashier",
  status: "active",
};

const roles = [
  "all",
  "super_admin",
  "admin",
  "manager",
  "cashier",
  "inventory_staff",
  "delivery_manager",
  "vendor_manager",
  "support",
];

const statuses = ["all", "active", "inactive"];

function statusClass(status) {
  return status === "active"
    ? "bg-green-50 text-green-700"
    : "bg-slate-100 text-slate-600";
}

function roleLabel(role) {
  return String(role || "staff").replaceAll("_", " ");
}

export default function StaffUsersPage() {
  const [staffUsers, setStaffUsers] = useState([]);
  const [summary, setSummary] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [editingUser, setEditingUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [staffResponse, summaryResponse] = await Promise.all([
        apiRequest("/admin/staff-users"),
        apiRequest("/admin/staff-users/summary"),
      ]);

      setStaffUsers(getPaginatorItems(staffResponse));
      setSummary(summaryResponse.data.summary);
    } catch (exception) {
      setError(exception.message || "Failed to load staff users.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredStaff = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return staffUsers.filter((user) => {
      const matchesSearch = !keyword
        ? true
        : [user.name, user.email, user.phone, user.role]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(keyword));

      const matchesRole = roleFilter === "all" ? true : user.role === roleFilter;

      const matchesStatus =
        statusFilter === "all" ? true : user.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [staffUsers, search, roleFilter, statusFilter]);

  function openCreateModal() {
    setEditingUser(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(user) {
    setEditingUser(user);
    setForm({
      name: user.name || user.first_name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
      role: user.role || "cashier",
      status: user.status || "active",
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingUser(null);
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
        name: form.name,
        email: form.email,
        phone: form.phone || null,
        role: form.role,
        status: form.status,
      };

      if (!editingUser || form.password) {
        payload.password = form.password;
      }

      if (editingUser) {
        await apiRequest(`/admin/staff-users/${editingUser.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/staff-users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to save staff user.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(user) {
    const confirmed = window.confirm(`Delete staff user "${user.name || user.email}"?`);

    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/admin/staff-users/${user.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to delete staff user.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading staff users..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total Staff</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary?.total_staff ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Active</p>
          <p className="mt-2 text-3xl font-black text-green-700">
            {summary?.active_staff ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Inactive</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary?.inactive_staff ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Admins</p>
          <p className="mt-2 text-3xl font-black text-blue-700">
            {summary?.admins ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Managers</p>
          <p className="mt-2 text-3xl font-black text-purple-700">
            {summary?.managers ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Cashiers</p>
          <p className="mt-2 text-3xl font-black text-amber-700">
            {summary?.cashiers ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950">
                Staff / User Management
              </h3>
              <p className="text-sm text-slate-500">
                Manage admins, managers, cashiers, inventory staff, delivery managers, and support users.
              </p>
            </div>

            <div className="flex flex-col gap-2 lg:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                placeholder="Search staff..."
              />

              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role === "all" ? "All Roles" : roleLabel(role)}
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
                onClick={loadData}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Refresh
              </button>

              <button
                onClick={openCreateModal}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Add Staff
              </button>
            </div>
          </div>
        </div>

        {filteredStaff.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No staff users found"
              description="Click Add Staff to create your first staff account."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Staff</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Created</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredStaff.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">
                        {user.name || user.first_name || "Staff User"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {user.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {user.phone || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                        {roleLabel(user.role)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          statusClass(user.status || "active"),
                        ].join(" ")}
                      >
                        {user.status || "active"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {user.created_at
                        ? new Date(user.created_at).toLocaleString()
                        : "N/A"}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(user)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(user)}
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
                  {editingUser ? "Edit Staff" : "Add Staff"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Staff accounts are used for admin, cashier, inventory, delivery, and support access.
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
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Staff name"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Email</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="staff@example.com"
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
                <label className="text-sm font-bold text-slate-700">
                  Password {editingUser ? "(leave empty to keep old password)" : ""}
                </label>
                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  required={!editingUser}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder={editingUser ? "Optional new password" : "Password"}
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Role</label>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  {roles
                    .filter((role) => role !== "all")
                    .map((role) => (
                      <option key={role} value={role}>
                        {roleLabel(role)}
                      </option>
                    ))}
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
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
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
                    : editingUser
                      ? "Update Staff"
                      : "Create Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}