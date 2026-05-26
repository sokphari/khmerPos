import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const emptyRiderForm = {
  name: "",
  phone: "",
  vehicle_type: "",
  vehicle_number: "",
  status: "available",
};

const deliveryStatuses = ["assigned", "picked_up", "delivered", "cancelled"];

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function statusClass(status) {
  if (status === "delivered") return "bg-green-50 text-green-700";
  if (status === "picked_up") return "bg-blue-50 text-blue-700";
  if (status === "assigned") return "bg-purple-50 text-purple-700";
  if (status === "cancelled") return "bg-red-50 text-red-700";
  return "bg-amber-50 text-amber-700";
}

export default function DeliveryPage() {
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [riders, setRiders] = useState([]);
  const [search, setSearch] = useState("");

  const [riderForm, setRiderForm] = useState(emptyRiderForm);
  const [isRiderModalOpen, setIsRiderModalOpen] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [assignForm, setAssignForm] = useState({
    rider_id: "",
    pickup_address: "",
    delivery_address: "",
    delivery_fee: "0",
    notes: "",
  });
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingRider, setIsSavingRider] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [summaryResponse, ordersResponse, ridersResponse] = await Promise.all([
        apiRequest("/admin/delivery/summary"),
        apiRequest("/admin/delivery/orders"),
        apiRequest("/admin/riders"),
      ]);

      setSummary(summaryResponse.data.summary);
      setOrders(getPaginatorItems(ordersResponse));
      setRiders(getPaginatorItems(ridersResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load delivery data.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return orders;

    return orders.filter((order) =>
      [
        order.order_number,
        order.status,
        order.customer_name,
        order.customer_phone,
        order.delivery_assignment?.status,
        order.delivery_assignment?.rider?.name,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword))
    );
  }, [orders, search]);

  function openRiderModal() {
    setRiderForm(emptyRiderForm);
    setIsRiderModalOpen(true);
  }

  function closeRiderModal() {
    setRiderForm(emptyRiderForm);
    setIsRiderModalOpen(false);
  }

  function handleRiderChange(event) {
    const { name, value } = event.target;
    setRiderForm((current) => ({ ...current, [name]: value }));
  }

  async function handleCreateRider(event) {
    event.preventDefault();
    setIsSavingRider(true);
    setError("");

    try {
      await apiRequest("/admin/riders", {
        method: "POST",
        body: JSON.stringify({
          name: riderForm.name,
          phone: riderForm.phone,
          vehicle_type: riderForm.vehicle_type || null,
          vehicle_number: riderForm.vehicle_number || null,
          status: riderForm.status,
        }),
      });

      closeRiderModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to create rider.");
    } finally {
      setIsSavingRider(false);
    }
  }

  function openAssignModal(order) {
    setSelectedOrder(order);
    setAssignForm({
      rider_id: riders.find((rider) => rider.status === "available")?.id || riders[0]?.id || "",
      pickup_address: order.branch?.address || "",
      delivery_address: "",
      delivery_fee: String(order.delivery_fee || 0),
      notes: "",
    });
    setIsAssignModalOpen(true);
  }

  function closeAssignModal() {
    setSelectedOrder(null);
    setAssignForm({
      rider_id: "",
      pickup_address: "",
      delivery_address: "",
      delivery_fee: "0",
      notes: "",
    });
    setIsAssignModalOpen(false);
  }

  function handleAssignChange(event) {
    const { name, value } = event.target;
    setAssignForm((current) => ({ ...current, [name]: value }));
  }

  async function handleAssignRider(event) {
    event.preventDefault();

    if (!selectedOrder) return;

    setIsAssigning(true);
    setError("");

    try {
      await apiRequest(`/admin/delivery/orders/${selectedOrder.id}/assign`, {
        method: "POST",
        body: JSON.stringify({
          rider_id: Number(assignForm.rider_id),
          pickup_address: assignForm.pickup_address || null,
          delivery_address: assignForm.delivery_address || null,
          delivery_fee: Number(assignForm.delivery_fee || 0),
          notes: assignForm.notes || null,
        }),
      });

      closeAssignModal();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to assign rider.");
    } finally {
      setIsAssigning(false);
    }
  }

  async function updateDeliveryStatus(assignment, status) {
    setIsUpdatingStatus(true);
    setError("");

    try {
      await apiRequest(`/admin/delivery/assignments/${assignment.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          note: `Delivery status changed to ${status}`,
        }),
      });

      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to update delivery status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading delivery data..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Delivery Orders</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary?.delivery_orders ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Pending</p>
          <p className="mt-2 text-3xl font-black text-amber-700">
            {summary?.pending_assignment ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Assigned</p>
          <p className="mt-2 text-3xl font-black text-purple-700">
            {summary?.assigned ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Picked Up</p>
          <p className="mt-2 text-3xl font-black text-blue-700">
            {summary?.picked_up ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Delivered</p>
          <p className="mt-2 text-3xl font-black text-green-700">
            {summary?.delivered ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Available Riders</p>
          <p className="mt-2 text-3xl font-black text-slate-950">
            {summary?.available_riders ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Delivery Orders</h3>
            <p className="text-sm text-slate-500">
              Assign riders and track hyperlocal delivery workflow.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              placeholder="Search delivery..."
            />

            <button
              onClick={loadData}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Refresh
            </button>

            <button
              onClick={openRiderModal}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              Add Rider
            </button>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No delivery orders found"
              description="Create a POS order with order type Delivery, then it will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Rider</th>
                  <th className="px-5 py-4">Delivery Fee</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Order Status</th>
                  <th className="px-5 py-4">Delivery Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredOrders.map((order) => {
                  const assignment = order.delivery_assignment;

                  return (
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
                        <p>{order.customer_name || order.customer?.name || "Walk-in"}</p>
                        <p className="text-xs">{order.customer_phone || order.customer?.phone || "No phone"}</p>
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {assignment?.rider?.name || "Not assigned"}
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-950">
                        {formatMoney(assignment?.delivery_fee || order.delivery_fee)}
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-950">
                        {formatMoney(order.grand_total)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                          {order.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={[
                            "rounded-full px-3 py-1 text-xs font-bold",
                            statusClass(assignment?.status || "pending_assignment"),
                          ].join(" ")}
                        >
                          {assignment?.status || "pending_assignment"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        {!assignment ? (
                          <button
                            onClick={() => openAssignModal(order)}
                            disabled={riders.length === 0}
                            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
                          >
                            Assign Rider
                          </button>
                        ) : (
                          <div className="flex justify-end gap-2">
                            {deliveryStatuses.map((status) => (
                              <button
                                key={status}
                                onClick={() => updateDeliveryStatus(assignment, status)}
                                disabled={isUpdatingStatus || assignment.status === status}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h3 className="text-lg font-bold text-slate-950">Riders</h3>
          <p className="text-sm text-slate-500">
            Current rider list for delivery assignment.
          </p>
        </div>

        {riders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No riders found"
              description="Click Add Rider to create your first delivery rider."
            />
          </div>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {riders.map((rider) => (
              <div key={rider.id} className="rounded-2xl border border-slate-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-black text-slate-950">{rider.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{rider.phone}</p>
                  </div>

                  <span
                    className={[
                      "rounded-full px-3 py-1 text-xs font-bold",
                      rider.status === "available"
                        ? "bg-green-50 text-green-700"
                        : rider.status === "busy"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-600",
                    ].join(" ")}
                  >
                    {rider.status}
                  </span>
                </div>

                <p className="mt-4 text-sm text-slate-500">
                  {rider.vehicle_type || "Vehicle"} • {rider.vehicle_number || "No number"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {isRiderModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">Add Rider</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Create rider for delivery assignment.
                </p>
              </div>

              <button
                onClick={closeRiderModal}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateRider} className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-bold text-slate-700">Name</label>
                <input
                  name="name"
                  value={riderForm.name}
                  onChange={handleRiderChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Rider name"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Phone</label>
                <input
                  name="phone"
                  value={riderForm.phone}
                  onChange={handleRiderChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="+855..."
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Vehicle Type</label>
                <input
                  name="vehicle_type"
                  value={riderForm.vehicle_type}
                  onChange={handleRiderChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Motorbike"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Vehicle Number</label>
                <input
                  name="vehicle_number"
                  value={riderForm.vehicle_number}
                  onChange={handleRiderChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Plate number"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Status</label>
                <select
                  name="status"
                  value={riderForm.status}
                  onChange={handleRiderChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="offline">Offline</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 md:col-span-2">
                <button
                  type="button"
                  onClick={closeRiderModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  disabled={isSavingRider}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isSavingRider ? "Saving..." : "Create Rider"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {isAssignModalOpen && selectedOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  Assign Rider
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Order: {selectedOrder.order_number}
                </p>
              </div>

              <button
                onClick={closeAssignModal}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleAssignRider} className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-bold text-slate-700">Rider</label>
                <select
                  name="rider_id"
                  value={assignForm.rider_id}
                  onChange={handleAssignChange}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="">Select rider</option>
                  {riders.map((rider) => (
                    <option key={rider.id} value={rider.id}>
                      {rider.name} • {rider.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Delivery Fee</label>
                <input
                  name="delivery_fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={assignForm.delivery_fee}
                  onChange={handleAssignChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Pickup Address</label>
                <textarea
                  name="pickup_address"
                  value={assignForm.pickup_address}
                  onChange={handleAssignChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Restaurant/branch pickup address"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Delivery Address</label>
                <textarea
                  name="delivery_address"
                  value={assignForm.delivery_address}
                  onChange={handleAssignChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Customer delivery address"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-bold text-slate-700">Notes</label>
                <textarea
                  name="notes"
                  value={assignForm.notes}
                  onChange={handleAssignChange}
                  className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Optional delivery note"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 md:col-span-2">
                <button
                  type="button"
                  onClick={closeAssignModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  disabled={isAssigning}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isAssigning ? "Assigning..." : "Assign Rider"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}