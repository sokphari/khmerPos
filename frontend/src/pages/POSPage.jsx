import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bakong_qr", label: "Bakong QR" },
  { value: "wallet", label: "Wallet" },
  { value: "unpaid", label: "Unpaid / Pay Later" },
];

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function getProductPrice(product) {
  return Number(product.price ?? product.selling_price ?? product.sale_price ?? 0);
}

function getStock(product) {
  if (product.stock?.available_qty !== undefined) {
    return Number(product.stock.available_qty || 0);
  }

  if (product.inventory_stock?.available_qty !== undefined) {
    return Number(product.inventory_stock.available_qty || 0);
  }

  if (product.available_qty !== undefined) {
    return Number(product.available_qty || 0);
  }

  return 0;
}

export default function POSPage() {
  const [products, setProducts] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);

  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");

  const [orderType, setOrderType] = useState("dine_in");
  const [tableLabel, setTableLabel] = useState("A1");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("cash");

  const [bakongQrData, setBakongQrData] = useState(null);
  const [bakongQrImage, setBakongQrImage] = useState("");
  const [isBakongModalOpen, setIsBakongModalOpen] = useState(false);
  const [isGeneratingBakong, setIsGeneratingBakong] = useState(false);
  const [isCheckingBakong, setIsCheckingBakong] = useState(false);
  const [bakongCheckMessage, setBakongCheckMessage] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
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
      setRecentOrders(getPaginatorItems(ordersResponse));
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

    return products.filter((product) => {
      if (!keyword) return true;

      return [product.name, product.sku, product.category?.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword));
    });
  }, [products, search]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      return sum + Number(item.quantity) * Number(item.unit_price);
    }, 0);
  }, [cart]);

  const taxTotal = 0;
  const grandTotal = subtotal + taxTotal;

  function addToCart(product) {
    setCart((current) => {
      const existing = current.find((item) => item.product_id === product.id);

      if (existing) {
        return current.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: Number(item.quantity) + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          product_id: product.id,
          product_name: product.name,
          unit_price: getProductPrice(product),
          quantity: 1,
        },
      ];
    });
  }

  function updateQuantity(productId, quantity) {
    const nextQuantity = Number(quantity || 0);

    if (nextQuantity <= 0) {
      setCart((current) => current.filter((item) => item.product_id !== productId));
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.product_id === productId
          ? { ...item, quantity: nextQuantity }
          : item
      )
    );
  }

  function clearCart() {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setSelectedPaymentMethod("cash");
    setBakongQrData(null);
    setBakongQrImage("");
    setBakongCheckMessage("");
  }

  async function generateBakongQr() {
    if (cart.length === 0) return;

    setIsGeneratingBakong(true);
    setError("");
    setBakongCheckMessage("");

    try {
      const billNumber = `POS-${Date.now()}`;

      const response = await apiRequest("/admin/bakong/generate-qr", {
        method: "POST",
        body: JSON.stringify({
          amount: Number(grandTotal.toFixed(2)),
          bill_number: billNumber,
          store_label: "KhmerPOS",
          terminal_label: "POS",
        }),
      });

      const qrPayload = response.data.qr;
      const qrImage = await QRCode.toDataURL(qrPayload, {
        width: 280,
        margin: 2,
        errorCorrectionLevel: "M",
      });

      setBakongQrData(response.data);
      setBakongQrImage(qrImage);
      setIsBakongModalOpen(true);
    } catch (exception) {
      setError(exception.message || "Failed to generate Bakong QR.");
    } finally {
      setIsGeneratingBakong(false);
    }
  }

  async function checkBakongPayment() {
    if (!bakongQrData?.md5) return;

    setIsCheckingBakong(true);
    setBakongCheckMessage("");

    try {
      const response = await apiRequest("/admin/bakong/check-payment", {
        method: "POST",
        body: JSON.stringify({
          md5: bakongQrData.md5,
        }),
      });

      setBakongCheckMessage(JSON.stringify(response.data.response));
    } catch (exception) {
      setBakongCheckMessage(exception.message || "Unable to check payment.");
    } finally {
      setIsCheckingBakong(false);
    }
  }

  async function createOrder(paymentMethod = selectedPaymentMethod) {
    if (cart.length === 0) return;

    if (paymentMethod === "bakong_qr" && !bakongQrData) {
      await generateBakongQr();
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const payload = {
        order_type: orderType,
        table_label: orderType === "dine_in" ? tableLabel || "A1" : null,
        customer_name: customerName || null,
        customer_phone: customerPhone || null,
        payment_method: paymentMethod,
        notes:
          paymentMethod === "bakong_qr" && bakongQrData
            ? `Bakong QR MD5: ${bakongQrData.md5 || ""}, Bill: ${bakongQrData.bill_number || ""}`
            : paymentMethod === "unpaid"
              ? "Order saved as unpaid."
              : null,
        items: cart.map((item) => ({
          product_id: item.product_id,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
        })),
      };

      await apiRequest("/admin/pos/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setIsBakongModalOpen(false);
      clearCart();
      await loadData();
    } catch (exception) {
      setError(exception.message || "Failed to create POS order.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <LoadingCard message="Loading POS..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={loadData} /> : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  POS Products
                </h3>
                <p className="text-sm text-slate-500">
                  Select products and create real POS orders.
                </p>
              </div>

              <button
                onClick={loadData}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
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
            <EmptyState
              title="No products found"
              description="Create products or run demo seeder first."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="mb-4 h-32 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="mb-4 flex h-32 w-full items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-400">
                      No Image
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-black text-slate-950">{product.name}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {product.category?.name || "No category"}
                      </p>
                    </div>

                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                      Available
                    </span>
                  </div>

                  <p className="mt-4 text-xl font-black text-blue-700">
                    {formatMoney(getProductPrice(product))}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Stock: {getStock(product).toFixed(3)}
                  </p>
                </button>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-950">
                Recent POS Orders
              </h3>
              <p className="text-sm text-slate-500">
                Latest real POS orders from backend.
              </p>
            </div>

            {recentOrders.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No POS orders yet"
                  description="Create your first order from the POS cart."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentOrders.slice(0, 6).map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col gap-2 p-5 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <p className="font-black text-slate-950">
                        {order.order_number}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {order.order_type} • {order.table_label || "No table"} •{" "}
                        {order.status}
                      </p>
                    </div>

                    <div className="text-left md:text-right">
                      <p className="font-black text-blue-700">
                        {formatMoney(order.grand_total)}
                      </p>
                      <p className="mt-1 text-xs font-bold text-slate-500">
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
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <h3 className="text-lg font-bold text-slate-950">Current Order</h3>
              <p className="mt-1 text-sm text-slate-500">
                {orderType}
                {orderType === "dine_in" ? ` • Table ${tableLabel || "A1"}` : ""}
              </p>
            </div>

            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
              Open
            </span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-sm font-bold text-slate-700">
                Order Type
              </label>
              <select
                value={orderType}
                onChange={(event) => setOrderType(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              >
                <option value="dine_in">Dine In</option>
                <option value="takeaway">Takeaway</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>

            {orderType === "dine_in" ? (
              <div>
                <label className="text-sm font-bold text-slate-700">
                  Table
                </label>
                <input
                  value={tableLabel}
                  onChange={(event) => setTableLabel(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  placeholder="A1"
                />
              </div>
            ) : null}
          </div>

          <div className="mt-4">
            <label className="text-sm font-bold text-slate-700">
              Payment Method
            </label>
            <select
              value={selectedPaymentMethod}
              onChange={(event) => {
                setSelectedPaymentMethod(event.target.value);
                setBakongQrData(null);
                setBakongQrImage("");
                setBakongCheckMessage("");
              }}
              className="mt-2 w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
            >
              {paymentMethods.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <input
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              placeholder="Customer name optional"
            />

            <input
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              placeholder="Customer phone optional"
            />
          </div>

          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 p-4">
            {cart.length === 0 ? (
              <div className="py-8 text-center">
                <p className="font-black text-slate-950">Cart is empty</p>
                <p className="mt-2 text-sm text-slate-500">
                  Click products to add them to current POS order.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-950">
                        {item.product_name}
                      </p>
                      <p className="text-sm text-slate-500">
                        {formatMoney(item.unit_price)}
                      </p>
                    </div>

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={item.quantity}
                      onChange={(event) =>
                        updateQuantity(item.product_id, event.target.value)
                      }
                      className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-bold"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 space-y-3 border-t border-slate-200 pt-5">
            <div className="flex justify-between text-sm text-slate-500">
              <span>Subtotal</span>
              <span className="font-bold text-slate-950">
                {formatMoney(subtotal)}
              </span>
            </div>

            <div className="flex justify-between text-sm text-slate-500">
              <span>Tax</span>
              <span className="font-bold text-slate-950">
                {formatMoney(taxTotal)}
              </span>
            </div>

            <div className="flex justify-between text-xl font-black text-slate-950">
              <span>Total</span>
              <span className="text-blue-700">{formatMoney(grandTotal)}</span>
            </div>

            {selectedPaymentMethod === "bakong_qr" ? (
              <button
                onClick={generateBakongQr}
                disabled={cart.length === 0 || isGeneratingBakong || isSaving}
                className="w-full rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:bg-red-300"
              >
                {isGeneratingBakong ? "Generating QR..." : "Generate Bakong QR"}
              </button>
            ) : (
              <button
                onClick={() => createOrder(selectedPaymentMethod)}
                disabled={cart.length === 0 || isSaving}
                className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
              >
                {isSaving
                  ? "Saving..."
                  : selectedPaymentMethod === "unpaid"
                    ? "Save Unpaid Order"
                    : `Pay With ${
                        paymentMethods.find((item) => item.value === selectedPaymentMethod)?.label || "Selected Method"
                      }`}
              </button>
            )}

            <button
              onClick={() => createOrder("unpaid")}
              disabled={cart.length === 0 || isSaving}
              className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Save As Unpaid / Send KOT
            </button>

            <button
              onClick={clearCart}
              disabled={cart.length === 0 || isSaving}
              className="w-full rounded-xl border border-red-200 px-5 py-3 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              Clear Cart
            </button>
          </div>
        </aside>
      </div>

      {isBakongModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="my-8 w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h3 className="text-xl font-black text-slate-950">
                  Bakong KHQR Payment
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Customer scans this QR with Bakong or bank app.
                </p>
              </div>

              <button
                onClick={() => setIsBakongModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-6 text-center">
              <div className="mx-auto inline-flex rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                {bakongQrImage ? (
                  <img
                    src={bakongQrImage}
                    alt="Bakong KHQR"
                    className="h-72 w-72"
                  />
                ) : null}
              </div>

              <p className="mt-5 text-3xl font-black text-red-600">
                {formatMoney(bakongQrData?.amount)}
              </p>

              <p className="mt-2 text-sm font-bold text-slate-700">
                Bill: {bakongQrData?.bill_number}
              </p>

              <p className="mt-1 text-xs text-slate-400 break-all">
                MD5: {bakongQrData?.md5 || "N/A"}
              </p>

              <div className="mt-6 grid gap-3">
                <button
                  onClick={checkBakongPayment}
                  disabled={isCheckingBakong || !bakongQrData?.md5}
                  className="rounded-xl border border-red-200 px-5 py-3 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  {isCheckingBakong ? "Checking..." : "Check Bakong Payment"}
                </button>

                {bakongCheckMessage ? (
                  <div className="rounded-xl bg-slate-50 p-3 text-left text-xs font-semibold text-slate-600 break-all">
                    {bakongCheckMessage}
                  </div>
                ) : null}

                <button
                  onClick={() => createOrder("bakong_qr")}
                  disabled={isSaving}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-blue-300"
                >
                  {isSaving ? "Creating Order..." : "Create Paid Order"}
                </button>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Use “Create Paid Order” after customer payment is confirmed in your Bakong/bank app.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}