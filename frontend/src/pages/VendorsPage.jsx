const vendors = [
  { name: "Demo Restaurant", type: "Restaurant", status: "Active", orders: 0 },
  { name: "Demo Grocery", type: "Grocery", status: "Pending", orders: 0 },
  { name: "Demo Pharmacy", type: "Pharmacy", status: "Pending", orders: 0 },
];

export default function VendorsPage() {
  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-950">Vendors</h3>
          <p className="text-sm text-slate-500">
            Manage marketplace vendors, stores, approvals, and performance.
          </p>
        </div>

        <button className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
          Add Vendor
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {vendors.map((vendor) => (
          <div
            key={vendor.name}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-lg font-bold text-slate-950">{vendor.name}</h4>
                <p className="mt-1 text-sm text-slate-500">{vendor.type}</p>
              </div>
              <span
                className={[
                  "rounded-full px-3 py-1 text-xs font-bold",
                  vendor.status === "Active"
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700",
                ].join(" ")}
              >
                {vendor.status}
              </span>
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Total Orders</p>
              <p className="mt-2 text-2xl font-bold text-slate-950">
                {vendor.orders}
              </p>
            </div>

            <button className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
              Manage Vendor
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
