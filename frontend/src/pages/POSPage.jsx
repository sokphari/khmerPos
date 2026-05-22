import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

export default function POSPage() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [search, setSearch] = useState("");

  const [orderType, setOrderType] = useState("dine_in");
  const [tableLabel, setTableLabel] = useState("A1");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    setIsLoading(true);
    setError("");

    try {
      const [productsResponse, ordersResponse] = await Promise.all([
        apiRequest("/admin/products"),
        apiRequest("/admin/pos/orders"),
      ]);

      setProducts(getPaginatorItems(productsResponse));
      setOrders(getPaginatorItems(ordersResponse));
    } catch (exception) {
      setError(exception.message || "Failed to load POS data.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return products;
    }

    return products.filter((product) =>
      [product.name, product.sku, product.category?.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword))
    );
  }, [products, search]);

  const subtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * item.qty,
    0
  );

  const tax = 0;
  const total = subtotal + tax;

  function addToCart(product) {
    setCreatedOrder(null);

    setCartItems((current) => {
      const existing = current.find((item) => item.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }

      return [
        ...current,
        {
          id: product.id,
          name: product.name,
          sku: product.sku,
          price: Number(product.price || 0),
          qty: 1,
        },
      ];
    });
  }

  function increaseQty(productId) {
    setCartItems((current) =>
      current.map((item) =>
        item.id === productId ? { ...item, qty: item.qty + 1 } : item
      )
    );
  }

  function decreaseQty(productId) {
    setCartItems((current) =>
      current
        .map((item) =>
          item.id === productId ? { ...item, qty: item.qty - 1 } : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  function clearCart() {
    setCartItems([]);
    setCreatedOrder(null);
  }

  async function handleCreateOrder(event) {
    event.preventDefault();

    if (cartItems.length === 0) {
      return;
    }

    setIsCreatingOrder(true);
    setError("");
    setCreatedOrder(null);

    try {
      const response = await apiRequest("/admin/pos/orders", {
        method: "POST",
        body: JSON.stringify({
          order_type: orderType,
          table_label: orderType === "dine_in" ? tableLabel : null,
          customer_name: customerName || null,
          customer_phone: customerPhone || null,
          payment_method: paymentMethod,
          amount_paid: paymentMethod === "unpaid" ? 0 : total,
          items: cartItems.map((item) => ({
            product_id: item.id,
            quantity: item.qty,
          })),
        }),
      });

      setCreatedOrder(response.data);
      setCartItems([]);
      setIsPayModalOpen(false);
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to create POS order.");
    } finally {
      setIsCreatingOrder(false);
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading POS products..." />;
  }

  return (
    <div className="space-y-5">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      {createdOrder ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-5 shadow-sm">
          <p className="text-sm font-black text-green-800">
            Order created successfully: {createdOrder.order_number}
          </p>
          <p className="mt-1 text-sm text-green-700">
            Total: ${Number(createdOrder.grand_total || 0).toFixed(2)} • Payment:{" "}
            {createdOrder.payment_status}
          </p>
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950">POS Products</h3>
                <p className="text-sm text-slate-500">
                  Select products and create real POS orders.
                </p>
              </div>

              <button
                onClick={loadData}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Refresh
              </button>
            </div>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              placeholder="Search product by name, SKU, or category..."
            />
          </div>

          {filteredProducts.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                title="No products found"
                description="Create products or run demo seeder first."
              />
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={!product.is_available || product.status !== "active"}
                  className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex h-24 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-400">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full w-full rounded-xl object-cover"
                      />
                    ) : (
                      "Product Image"
                    )}
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-950">{product.name}</h3>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        {product.category?.name || "No category"}
                      </p>
                    </div>

                    <span
                      className={[
                        "rounded-full px-2.5 py-1 text-xs font-bold",
                        product.is_available
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-700",
                      ].join(" ")}
                    >
                      {product.is_available ? "Available" : "Off"}
                    </span>
                  </div>

                  <p className="mt-3 text-lg font-black text-blue-700">
                    ${Number(product.price || 0).toFixed(2)}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Stock:{" "}
                    {product.stock
                      ? Number(product.stock.available_qty || 0).toFixed(3)
                      : "0.000"}
                  </p>
                </button>
              ))}
            </div>
          )}

          <div className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-950">Recent POS Orders</h3>
              <p className="text-sm text-slate-500">
                Latest real POS orders from backend.
              </p>
            </div>

            {orders.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No POS orders yet"
                  description="Create your first order from the POS cart."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {orders.slice(0, 6).map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-950">
                        {order.order_number}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {order.order_type} • {order.status}
                      </p>
                    </div>

                    <div className="text-sm sm:text-right">
                      <p className="font-bold text-slate-950">
                        ${Number(order.grand_total || 0).toFixed(2)}
                      </p>
                      <p className="mt-1 text-slate-500">
                        {order.payment_status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-950">Current Order</h3>
              <p className="text-sm text-slate-500">
                {orderType} {orderType === "dine_in" ? `• Table ${tableLabel}` : ""}
              </p>
            </div>
            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
              Open
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-600">Order Type</label>
              <select
                value={orderType}
                onChange={(event) => setOrderType(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                <option value="dine_in">Dine In</option>
                <option value="takeaway">Takeaway</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Table</label>
              <input
                value={tableLabel}
                onChange={(event) => setTableLabel(event.target.value)}
                disabled={orderType !== "dine_in"}
                className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 disabled:bg-slate-100"
                placeholder="A1"
              />
            </div>
          </div>

          {cartItems.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                title="Cart is empty"
                description="Click products to add them to current POS order."
              />
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {cartItems.map((item) => (
                <div key={item.id} className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{item.name}</p>
                      <p className="text-sm text-slate-500">
                        ${Number(item.price || 0).toFixed(2)} each
                      </p>
                    </div>

                    <p className="font-bold text-slate-950">
                      ${(Number(item.price || 0) * item.qty).toFixed(2)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => decreaseQty(item.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100"
                      >
                        -
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold text-slate-950">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => increaseQty(item.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => decreaseQty(item.id)}
                      className="text-xs font-bold text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-semibold text-slate-950">
                ${subtotal.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Tax</span>
              <span className="font-semibold text-slate-950">${tax.toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-lg">
              <span className="font-bold text-slate-950">Total</span>
              <span className="font-bold text-blue-700">${total.toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-6 grid gap-3">
            <button
              onClick={() => setIsPayModalOpen(true)}
              disabled={cartItems.length === 0}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
            >
              Pay Now
            </button>

            <button
              disabled={cartItems.length === 0}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
            >
              Send KOT
            </button>

            <button
              onClick={clearCart}
              disabled={cartItems.length === 0}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
            >
              Clear Cart
            </button>
          </div>
        </aside>
      </div>

      {isPayModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-8 w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  Confirm POS Payment
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  This will create a real order, deduct stock, and record payment.
                </p>
              </div>

              <button
                onClick={() => setIsPayModalOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Customer Name
                  </label>
                  <input
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Customer Phone
                  </label>
                  <input
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-bold text-slate-700">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bakong_qr">Bakong QR</option>
                  <option value="wallet">Wallet</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Items</span>
                  <span className="font-bold text-slate-950">{cartItems.length}</span>
                </div>
                <div className="mt-2 flex justify-between text-lg">
                  <span className="font-black text-slate-950">Total</span>
                  <span className="font-black text-blue-700">${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  disabled={isCreatingOrder}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isCreatingOrder ? "Creating..." : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}