const categories = ["All", "Rice", "Noodles", "Drinks", "Coffee", "Dessert"];

const products = [
  { name: "Fried Rice", price: 3.5 },
  { name: "Beef Noodle", price: 4.0 },
  { name: "Iced Coffee", price: 1.5 },
  { name: "Milk Tea", price: 2.0 },
  { name: "Chicken Rice", price: 3.0 },
  { name: "Coca Cola", price: 1.0 },
];

const cartItems = [
  { name: "Fried Rice", qty: 2, price: 7.0 },
  { name: "Iced Coffee", qty: 1, price: 1.5 },
];

export default function POSPage() {
  const subtotal = cartItems.reduce((sum, item) => sum + item.price, 0);
  const tax = 0;
  const total = subtotal + tax;

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
      <div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {categories.map((category, index) => (
              <button
                key={category}
                className={[
                  "rounded-xl px-4 py-2 text-sm font-semibold",
                  index === 0
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200",
                ].join(" ")}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <button
              key={product.name}
              className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex h-24 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-400">
                Product Image
              </div>
              <h3 className="mt-4 font-bold text-slate-950">{product.name}</h3>
              <p className="mt-1 text-sm font-semibold text-blue-700">
                ${product.price.toFixed(2)}
              </p>
            </button>
          ))}
        </div>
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

        <div className="mt-5 space-y-3">
          {cartItems.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between rounded-xl bg-slate-50 p-4"
            >
              <div>
                <p className="font-semibold text-slate-950">{item.name}</p>
                <p className="text-sm text-slate-500">Qty: {item.qty}</p>
              </div>
              <p className="font-bold text-slate-950">${item.price.toFixed(2)}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal</span>
            <span className="font-semibold text-slate-950">${subtotal.toFixed(2)}</span>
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
          <button className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700">
            Pay Now
          </button>
          <button className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Send KOT
          </button>
          <button className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Hold Order
          </button>
        </div>
      </aside>
    </div>
  );
}
