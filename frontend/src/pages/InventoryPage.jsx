const products = [
  { name: "Rice 25kg", sku: "INV-001", stock: 12, status: "In Stock" },
  { name: "Chicken Breast", sku: "INV-002", stock: 3, status: "Low Stock" },
  { name: "Coffee Beans", sku: "INV-003", stock: 8, status: "In Stock" },
  { name: "Milk 1L", sku: "INV-004", stock: 2, status: "Low Stock" },
];

export default function InventoryPage() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-950">Stock Overview</h3>
          <p className="text-sm text-slate-500">
            Manage product stock quantity and low stock alerts.
          </p>
        </div>

        <button className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
          Stock In
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-4">Product</th>
              <th className="px-5 py-4">SKU</th>
              <th className="px-5 py-4">Stock</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {products.map((product) => (
              <tr key={product.sku}>
                <td className="px-5 py-4 font-semibold text-slate-950">
                  {product.name}
                </td>
                <td className="px-5 py-4 text-slate-500">{product.sku}</td>
                <td className="px-5 py-4 font-semibold text-slate-950">
                  {product.stock}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={[
                      "rounded-full px-3 py-1 text-xs font-bold",
                      product.status === "Low Stock"
                        ? "bg-red-50 text-red-700"
                        : "bg-green-50 text-green-700",
                    ].join(" ")}
                  >
                    {product.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                    Adjust
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
