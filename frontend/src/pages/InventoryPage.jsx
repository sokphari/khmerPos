import { useEffect, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

export default function InventoryPage() {
  const [stocks, setStocks] = useState([]);
  const [movements, setMovements] = useState([]);
  const [selectedStock, setSelectedStock] = useState(null);
  const [movementType, setMovementType] = useState("stock-in");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadInventory() {
    setIsLoading(true);
    setError("");

    try {
      const [stocksResponse, movementsResponse] = await Promise.all([
        apiRequest("/admin/inventory/stocks"),
        apiRequest("/admin/inventory/movements"),
      ]);

      setStocks(getPaginatorItems(stocksResponse));
      setMovements(getPaginatorItems(movementsResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load inventory.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadInventory();
  }, []);

  function openMovementModal(stock, type) {
    setSelectedStock(stock);
    setMovementType(type);
    setQuantity("");
    setNote("");
  }

  function closeMovementModal() {
    setSelectedStock(null);
    setQuantity("");
    setNote("");
  }

  async function handleSubmitMovement(event) {
    event.preventDefault();

    if (!selectedStock) {
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const endpoint =
        movementType === "stock-in"
          ? "/admin/inventory/stock-in"
          : movementType === "stock-out"
            ? "/admin/inventory/stock-out"
            : "/admin/inventory/adjust";

      await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({
          product_id: selectedStock.product_id,
          product_variant_id: selectedStock.product_variant_id,
          quantity: Number(quantity),
          note,
        }),
      });

      closeMovementModal();
      await loadInventory();
    } catch (exception) {
      setError(exception.message || "Failed to update stock.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading inventory..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadInventory} /> : null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Stock Overview</h3>
            <p className="text-sm text-slate-500">
              Real stock data from Laravel inventory API.
            </p>
          </div>

          <button
            onClick={loadInventory}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {stocks.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No inventory stock found"
              description="Create products or run demo seeder first."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-5 py-4">Variant</th>
                  <th className="px-5 py-4">Branch</th>
                  <th className="px-5 py-4">Available</th>
                  <th className="px-5 py-4">Reserved</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {stocks.map((stock) => (
                  <tr key={stock.id}>
                    <td className="px-5 py-4 font-semibold text-slate-950">
                      {stock.product?.name || "Unknown product"}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {stock.variant?.name || "Default"}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {stock.branch?.name || "No branch"}
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-950">
                      {Number(stock.available_qty || 0).toFixed(3)}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {Number(stock.reserved_qty || 0).toFixed(3)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-bold",
                          stock.stock_status === "low_stock"
                            ? "bg-red-50 text-red-700"
                            : "bg-green-50 text-green-700",
                        ].join(" ")}
                      >
                        {stock.stock_status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openMovementModal(stock, "stock-in")}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Stock In
                        </button>
                        <button
                          onClick={() => openMovementModal(stock, "stock-out")}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Stock Out
                        </button>
                        <button
                          onClick={() => openMovementModal(stock, "adjust")}
                          className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                        >
                          Adjust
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

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h3 className="text-lg font-bold text-slate-950">
            Recent Stock Movements
          </h3>
          <p className="text-sm text-slate-500">
            Every stock change is stored as movement history.
          </p>
        </div>

        {movements.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No stock movements yet"
              description="Use Stock In, Stock Out, or Adjust to create movement history."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {movements.slice(0, 8).map((movement) => (
              <div
                key={movement.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-bold text-slate-950">
                    {movement.product?.name || "Unknown product"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {movement.movement_type} • {movement.note || "No note"}
                  </p>
                </div>

                <div className="text-sm">
                  <p className="font-bold text-slate-950">
                    Qty: {Number(movement.quantity || 0).toFixed(3)}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {Number(movement.previous_qty || 0).toFixed(3)} →{" "}
                    {Number(movement.new_qty || 0).toFixed(3)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedStock ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-black text-slate-950">
              {movementType === "stock-in"
                ? "Stock In"
                : movementType === "stock-out"
                  ? "Stock Out"
                  : "Adjust Stock"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Product:{" "}
              <span className="font-bold text-slate-800">
                {selectedStock.product?.name}
              </span>
            </p>

            <form onSubmit={handleSubmitMovement} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-bold text-slate-700">
                  {movementType === "adjust" ? "New Quantity" : "Quantity"}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Enter quantity"
                />
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">Note</label>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="Optional note"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={closeMovementModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  disabled={isSubmitting}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isSubmitting ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}