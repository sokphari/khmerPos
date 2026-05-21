import { useEffect, useMemo, useState } from "react";
import { apiRequest, getPaginatorItems } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

export default function POSPage() {
  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProducts() {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiRequest("/admin/products");
      setProducts(getPaginatorItems(response));
    } catch (exception) {
      setError(exception.message || "Failed to load products.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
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
  }

  if (isLoading) {
    return <LoadingCard message="Loading POS products..." />;
  }

  if (error) {
    return <ErrorAlert message={error} onRetry={loadProducts} />;
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
      <div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950">POS Products</h3>
              <p className="text-sm text-slate-500">
                Select products from real Laravel product API.
              </p>
            </div>

            <button
              onClick={loadProducts}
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
              description="Create products from backend API or run demo seeder."
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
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
                  SKU: {product.sku || "N/A"}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Current Order</h3>
            <p className="text-sm text-slate-500">Dine-in • Table A1</p>
          </div>
          <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
            Open
          </span>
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
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 p-4"
              >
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
            <span className="font-semibold text-slate-950">
              ${tax.toFixed(2)}
            </span>
          </div>

          <div className="flex justify-between text-lg">
            <span className="font-bold text-slate-950">Total</span>
            <span className="font-bold text-blue-700">
              ${total.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-3">
          <button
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
  );
}