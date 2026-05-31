import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptySupplierForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  contact_person: "",
  status: "active",
  notes: "",
};

const emptyPurchaseForm = {
  supplier_id: "",
  business_id: "",
  branch_id: "",
  purchase_date: new Date().toISOString().slice(0, 10),
  expected_date: "",
  notes: "",
  items: [
    {
      product_id: "",
      quantity: "1",
      unit_cost: "0",
      notes: "",
    },
  ],
};

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function statusClass(status) {
  if (status === "received") return "bg-green-50 text-green-700";
  if (status === "cancelled") return "bg-red-50 text-red-700";
  return "bg-amber-50 text-amber-700";
}

export default function PurchasesPage() {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierSummary, setSupplierSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [branches, setBranches] = useState([]);

  const [supplierForm, setSupplierForm] = useState(emptySupplierForm);
  const [purchaseForm, setPurchaseForm] = useState(emptyPurchaseForm);

  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [selectedPurchaseOrder, setSelectedPurchaseOrder] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingSupplier, setIsSavingSupplier] = useState(false);
  const [isSavingPurchase, setIsSavingPurchase] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [
        purchasesResponse,
        purchaseSummaryResponse,
        suppliersResponse,
        supplierSummaryResponse,
        productsResponse,
        businessesResponse,
        branchesResponse,
      ] = await Promise.all([
        apiRequest("/admin/purchase-orders"),
        apiRequest("/admin/purchase-orders/summary"),
        apiRequest("/admin/suppliers"),
        apiRequest("/admin/suppliers/summary"),
        apiRequest("/admin/products"),
        apiRequest("/admin/businesses").catch(() => ({ data: { data: [] } })),
        apiRequest("/admin/branches").catch(() => ({ data: { data: [] } })),
      ]);

      setPurchaseOrders(getPaginatorItems(purchasesResponse));
      setSummary(purchaseSummaryResponse.data.summary);
      setSuppliers(getPaginatorItems(suppliersResponse));
      setSupplierSummary(supplierSummaryResponse.data.summary);
      setProducts(getPaginatorItems(productsResponse));
      setBusinesses(getPaginatorItems(businessesResponse));
      setBranches(getPaginatorItems(branchesResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load purchases.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredPurchaseOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return purchaseOrders.filter((purchaseOrder) => {
      const matchesSearch = !keyword
        ? true
        : [
            purchaseOrder.po_number,
            purchaseOrder.status,
            purchaseOrder.supplier?.name,
            purchaseOrder.notes,
          ]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === "all" ? true : purchaseOrder.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [purchaseOrders, search, statusFilter]);

  function openSupplierModal() {
    setSupplierForm(emptySupplierForm);
    setIsSupplierModalOpen(true);
  }

  function closeSupplierModal() {
    setSupplierForm(emptySupplierForm);
    setIsSupplierModalOpen(false);
  }

  function openPurchaseModal() {
    setPurchaseForm(emptyPurchaseForm);
    setIsPurchaseModalOpen(true);
  }

  function closePurchaseModal() {
    setPurchaseForm(emptyPurchaseForm);
    setIsPurchaseModalOpen(false);
  }

  function handleSupplierChange(event) {
    const { name, value } = event.target;
    setSupplierForm((current) => ({ ...current, [name]: value }));
  }

  function handlePurchaseChange(event) {
    const { name, value } = event.target;
    setPurchaseForm((current) => ({ ...current, [name]: value }));
  }

  function handleItemChange(index, field, value) {
    setPurchaseForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  }

  function addItemRow() {
    setPurchaseForm((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          product_id: "",
          quantity: "1",
          unit_cost: "0",
          notes: "",
        },
      ],
    }));
  }

  function removeItemRow(index) {
    setPurchaseForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  const purchaseTotal = useMemo(() => {
    return purchaseForm.items.reduce((sum, item) => {
      return sum + Number(item.quantity || 0) * Number(item.unit_cost || 0);
    }, 0);
  }, [purchaseForm.items]);

  async function handleCreateSupplier(event) {
    event.preventDefault();
    setIsSavingSupplier(true);
    setError("");

    try {
      await apiRequest("/admin/suppliers", {
        method: "POST",
        body: JSON.stringify({
          name: supplierForm.name,
          phone: supplierForm.phone || null,
          email: supplierForm.email || null,
          address: supplierForm.address || null,
          contact_person: supplierForm.contact_person || null,
          status: supplierForm.status,
          notes: supplierForm.notes || null,
        }),
      });

      closeSupplierModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to create supplier.");
    } finally {
      setIsSavingSupplier(false);
    }
  }

  async function handleCreatePurchaseOrder(event) {
    event.preventDefault();
    setIsSavingPurchase(true);
    setError("");

    try {
      await apiRequest("/admin/purchase-orders", {
        method: "POST",
        body: JSON.stringify({
          supplier_id: purchaseForm.supplier_id ? Number(purchaseForm.supplier_id) : null,
          business_id: purchaseForm.business_id ? Number(purchaseForm.business_id) : null,
          branch_id: purchaseForm.branch_id ? Number(purchaseForm.branch_id) : null,
          purchase_date: purchaseForm.purchase_date,
          expected_date: purchaseForm.expected_date || null,
          notes: purchaseForm.notes || null,
          items: purchaseForm.items.map((item) => ({
            product_id: Number(item.product_id),
            quantity: Number(item.quantity || 0),
            unit_cost: Number(item.unit_cost || 0),
            notes: item.notes || null,
          })),
        }),
      });

      closePurchaseModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to create purchase order.");
    } finally {
      setIsSavingPurchase(false);
    }
  }

  async function receivePurchaseOrder(purchaseOrder) {
    const confirmed = window.confirm(`Receive ${purchaseOrder.po_number} into inventory stock?`);

    if (!confirmed) return;

    setIsActionLoading(true);
    setError("");

    try {
      await apiRequest(`/admin/purchase-orders/${purchaseOrder.id}/receive`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to receive purchase order.");
    } finally {
      setIsActionLoading(false);
    }
  }

  async function cancelPurchaseOrder(purchaseOrder) {
    const confirmed = window.confirm(`Cancel ${purchaseOrder.po_number}?`);

    if (!confirmed) return;

    setIsActionLoading(true);
    setError("");

    try {
      await apiRequest(`/admin/purchase-orders/${purchaseOrder.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelled" }),
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to cancel purchase order.");
    } finally {
      setIsActionLoading(false);
    }
  }

  async function deletePurchaseOrder(purchaseOrder) {
    const confirmed = window.confirm(`Delete ${purchaseOrder.po_number}?`);

    if (!confirmed) return;

    setIsActionLoading(true);
    setError("");

    try {
      await apiRequest(`/admin/purchase-orders/${purchaseOrder.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to delete purchase order.");
    } finally {
      setIsActionLoading(false);
    }
  }

  async function openPurchaseOrder(purchaseOrder) {
    setError("");

    try {
      const response = await apiRequest(`/admin/purchase-orders/${purchaseOrder.id}`);
      setSelectedPurchaseOrder(response.data);
    } catch (exception) {
      setError(exception.message || "Failed to load purchase order.");
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading purchases..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Suppliers</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {supplierSummary?.total_suppliers ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Purchase Orders</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary?.total_purchase_orders ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Ordered</p>
          <p className="mt-2 text-3xl font-black text-amber-700">
            {summary?.ordered_purchase_orders ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Received</p>
          <p className="mt-2 text-3xl font-black text-green-700">
            {summary?.received_purchase_orders ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Received Amount</p>
          <p className="mt-2 text-3xl font-black text-blue-700">
            {formatMoney(summary?.total_purchase_amount)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950">
                Purchase / Stock Receiving
              </h3>
              <p className="text-sm text-slate-500">
                Create supplier purchase orders and receive stock into inventory.
              </p>
            </div>

            <div className="flex flex-col gap-2 lg:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                placeholder="Search purchase..."
              />

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                <option value="all">All Status</option>
                <option value="ordered">Ordered</option>
                <option value="received">Received</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <button
                onClick={loadData}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Refresh
              </button>

              <button
                onClick={openSupplierModal}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Add Supplier
              </button>

              <button
                onClick={openPurchaseModal}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                New Purchase
              </button>
            </div>
          </div>
        </div>

        {filteredPurchaseOrders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No purchase orders found"
              description="Create a supplier and add a purchase order to receive inventory stock."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Purchase Order</th>
                  <th className="px-5 py-4">Supplier</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredPurchaseOrders.map((purchaseOrder) => (
                  <tr key={purchaseOrder.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">
                        {purchaseOrder.po_number}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {purchaseOrder.branch?.name || "No branch"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {purchaseOrder.supplier?.name || "No supplier"}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {purchaseOrder.items?.length || 0}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {formatMoney(purchaseOrder.grand_total)}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {String(purchaseOrder.purchase_date).slice(0, 10)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          statusClass(purchaseOrder.status),
                        ].join(" ")}
                      >
                        {purchaseOrder.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => openPurchaseOrder(purchaseOrder)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          View
                        </button>

                        {purchaseOrder.status === "ordered" ? (
                          <button
                            onClick={() => receivePurchaseOrder(purchaseOrder)}
                            disabled={isActionLoading}
                            className="rounded-lg border border-green-200 px-3 py-2 text-xs font-bold text-green-700 hover:bg-green-50 disabled:opacity-50"
                          >
                            Receive
                          </button>
                        ) : null}

                        {purchaseOrder.status === "ordered" ? (
                          <button
                            onClick={() => cancelPurchaseOrder(purchaseOrder)}
                            disabled={isActionLoading}
                            className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        ) : null}

                        {purchaseOrder.status !== "received" ? (
                          <button
                            onClick={() => deletePurchaseOrder(purchaseOrder)}
                            disabled={isActionLoading}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isSupplierModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">Add Supplier</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Suppliers are used for purchase and stock receiving.
                </p>
              </div>

              <button
                onClick={closeSupplierModal}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-bold text-slate-700">Name</label>
                <input
                  name="name"
                  value={supplierForm.name}
                  onChange={handleSupplierChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Supplier name"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Contact Person</label>
                <input
                  name="contact_person"
                  value={supplierForm.contact_person}
                  onChange={handleSupplierChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Contact person"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Phone</label>
                <input
                  name="phone"
                  value={supplierForm.phone}
                  onChange={handleSupplierChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="+855..."
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Email</label>
                <input
                  name="email"
                  type="email"
                  value={supplierForm.email}
                  onChange={handleSupplierChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="supplier@example.com"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Status</label>
                <select
                  name="status"
                  value={supplierForm.status}
                  onChange={handleSupplierChange}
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
                  value={supplierForm.address}
                  onChange={handleSupplierChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Supplier address"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={supplierForm.notes}
                  onChange={handleSupplierChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Internal notes"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 md:col-span-2">
                <button
                  type="button"
                  onClick={closeSupplierModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  disabled={isSavingSupplier}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isSavingSupplier ? "Saving..." : "Create Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {isPurchaseModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-5xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">New Purchase Order</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Select products, quantities, and cost to receive stock later.
                </p>
              </div>

              <button
                onClick={closePurchaseModal}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreatePurchaseOrder} className="mt-6 space-y-5">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="text-sm font-bold text-slate-700">Supplier</label>
                  <select
                    name="supplier_id"
                    value={purchaseForm.supplier_id}
                    onChange={handlePurchaseChange}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  >
                    <option value="">No supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">Purchase Date</label>
                  <input
                    name="purchase_date"
                    type="date"
                    value={purchaseForm.purchase_date}
                    onChange={handlePurchaseChange}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">Expected Date</label>
                  <input
                    name="expected_date"
                    type="date"
                    value={purchaseForm.expected_date}
                    onChange={handlePurchaseChange}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">Business</label>
                  <select
                    name="business_id"
                    value={purchaseForm.business_id}
                    onChange={handlePurchaseChange}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  >
                    <option value="">Auto from product</option>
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
                    value={purchaseForm.branch_id}
                    onChange={handlePurchaseChange}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  >
                    <option value="">Auto from product</option>
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">Total</label>
                  <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-blue-700">
                    {formatMoney(purchaseTotal)}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-200 p-4">
                  <h4 className="font-black text-slate-950">Purchase Items</h4>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Add Item
                  </button>
                </div>

                <div className="space-y-3 p-4">
                  {purchaseForm.items.map((item, index) => (
                    <div key={index} className="grid gap-3 rounded-xl border border-slate-200 p-3 md:grid-cols-[1fr_130px_130px_100px]">
                      <select
                        value={item.product_id}
                        onChange={(event) =>
                          handleItemChange(index, "product_id", event.target.value)
                        }
                        required
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                      >
                        <option value="">Select product</option>
                        {products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name} {product.sku ? `• ${product.sku}` : ""}
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="0.001"
                        step="0.001"
                        value={item.quantity}
                        onChange={(event) =>
                          handleItemChange(index, "quantity", event.target.value)
                        }
                        required
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                        placeholder="Qty"
                      />

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_cost}
                        onChange={(event) =>
                          handleItemChange(index, "unit_cost", event.target.value)
                        }
                        required
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                        placeholder="Cost"
                      />

                      <button
                        type="button"
                        onClick={() => removeItemRow(index)}
                        disabled={purchaseForm.items.length === 1}
                        className="rounded-xl border border-red-200 px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={purchaseForm.notes}
                  onChange={handlePurchaseChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Purchase notes"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={closePurchaseModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  disabled={isSavingPurchase}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isSavingPurchase ? "Saving..." : "Create Purchase Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {selectedPurchaseOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  {selectedPurchaseOrder.po_number}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedPurchaseOrder.supplier?.name || "No supplier"} • {selectedPurchaseOrder.status}
                </p>
              </div>

              <button
                onClick={() => setSelectedPurchaseOrder(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">Qty</th>
                    <th className="px-5 py-4">Received</th>
                    <th className="px-5 py-4">Unit Cost</th>
                    <th className="px-5 py-4 text-right">Subtotal</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {selectedPurchaseOrder.items?.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-4 font-bold text-slate-950">
                        {item.product_name}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {Number(item.quantity || 0).toFixed(3)}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {Number(item.received_quantity || 0).toFixed(3)}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {formatMoney(item.unit_cost)}
                      </td>
                      <td className="px-5 py-4 text-right font-bold text-slate-950">
                        {formatMoney(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex justify-end">
              <p className="text-xl font-black text-blue-700">
                Total: {formatMoney(selectedPurchaseOrder.grand_total)}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}