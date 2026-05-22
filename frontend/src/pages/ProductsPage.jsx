import { useEffect, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = {
  business_id: "",
  branch_id: "",
  category_id: "",
  name: "",
  sku: "",
  price: "",
  cost_price: "",
  description: "",
  image_url: "",
  is_available: true,
  status: "active",
  initial_stock: "",
  low_stock_threshold: "5",
};

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [categories, setCategories] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [productsResponse, businessesResponse, branchesResponse, categoriesResponse] =
        await Promise.all([
          apiRequest("/admin/products"),
          apiRequest("/admin/businesses"),
          apiRequest("/admin/branches"),
          apiRequest("/admin/categories"),
        ]);

      setProducts(getPaginatorItems(productsResponse));
      setBusinesses(getPaginatorItems(businessesResponse));
      setBranches(getPaginatorItems(branchesResponse));
      setCategories(getPaginatorItems(categoriesResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load products.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openCreateModal() {
    setEditingProduct(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setForm({
      business_id: product.business_id || "",
      branch_id: product.branch_id || "",
      category_id: product.category_id || "",
      name: product.name || "",
      sku: product.sku || "",
      price: product.price || "",
      cost_price: product.cost_price || "",
      description: product.description || "",
      image_url: product.image_url || "",
      is_available: Boolean(product.is_available),
      status: product.status || "active",
      initial_stock: "",
      low_stock_threshold: "5",
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditingProduct(null);
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function normalizePayload() {
    const payload = {
      business_id: form.business_id ? Number(form.business_id) : null,
      branch_id: form.branch_id ? Number(form.branch_id) : null,
      category_id: form.category_id ? Number(form.category_id) : null,
      name: form.name,
      sku: form.sku || null,
      price: Number(form.price || 0),
      cost_price: Number(form.cost_price || 0),
      description: form.description || null,
      image_url: form.image_url || null,
      is_available: form.is_available,
      status: form.status,
    };

    if (!editingProduct) {
      payload.initial_stock = Number(form.initial_stock || 0);
      payload.low_stock_threshold = Number(form.low_stock_threshold || 5);
    }

    return payload;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");

    try {
      const payload = normalizePayload();

      if (editingProduct) {
        await apiRequest(`/admin/products/${editingProduct.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to save product.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(`Delete product "${product.name}"?`);

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await apiRequest(`/admin/products/${product.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to delete product.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading products..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Products</h3>
            <p className="text-sm text-slate-500">
              Manage POS products, prices, categories, branches, and stock setup.
            </p>
          </div>

          <div className="flex gap-2">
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
              Add Product
            </button>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No products found"
              description="Click Add Product to create your first POS product."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-5 py-4">SKU</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Branch</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Stock</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-400">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="h-full w-full rounded-xl object-cover"
                            />
                          ) : (
                            "IMG"
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-950">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {product.business?.name || "No business"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {product.sku || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {product.category?.name || "No category"}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {product.branch?.name || "No branch"}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      ${Number(product.price || 0).toFixed(2)}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {product.stock
                        ? Number(product.stock.available_qty || 0).toFixed(3)
                        : "0.000"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          product.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600",
                        ].join(" ")}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(product)}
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
          <div className="my-8 w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {editingProduct ? "Edit Product" : "Add Product"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {editingProduct
                    ? "Update product details."
                    : "Create a product with initial inventory stock."}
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
                  Product Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Example: Fried Rice"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">SKU</label>
                <input
                  name="sku"
                  value={form.sku}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Example: FOOD-FRIED-RICE"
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
                <label className="text-sm font-bold text-slate-700">Category</label>
                <select
                  name="category_id"
                  value={form.category_id}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="">No category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Image URL</label>
                <input
                  name="image_url"
                  value={form.image_url}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Price</label>
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={handleChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Cost Price</label>
                <input
                  name="cost_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.cost_price}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="0.00"
                />
              </div>

              {!editingProduct ? (
                <>
                  <div>
                    <label className="text-sm font-bold text-slate-700">
                      Initial Stock
                    </label>
                    <input
                      name="initial_stock"
                      type="number"
                      min="0"
                      step="0.001"
                      value={form.initial_stock}
                      onChange={handleChange}
                      className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-700">
                      Low Stock Threshold
                    </label>
                    <input
                      name="low_stock_threshold"
                      type="number"
                      min="0"
                      step="0.001"
                      value={form.low_stock_threshold}
                      onChange={handleChange}
                      className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                      placeholder="5"
                    />
                  </div>
                </>
              ) : null}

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

              <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700">
                <input
                  type="checkbox"
                  name="is_available"
                  checked={form.is_available}
                  onChange={handleChange}
                  className="h-4 w-4"
                />
                Available in POS
              </label>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">
                  Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Optional product description"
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
                    : editingProduct
                      ? "Update Product"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}