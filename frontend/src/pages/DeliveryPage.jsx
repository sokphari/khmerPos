const deliveries = [
  { order: "#ORD-1001", customer: "Walk-in Customer", rider: "Not assigned", status: "Preparing" },
  { order: "#ORD-1002", customer: "Online Customer", rider: "Rider 01", status: "On The Way" },
  { order: "#ORD-1003", customer: "Phone Order", rider: "Rider 02", status: "Delivered" },
];

export default function DeliveryPage() {
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h3 className="text-lg font-bold text-slate-950">Delivery Orders</h3>
          <p className="text-sm text-slate-500">
            Track delivery order status and rider assignment.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {deliveries.map((item) => (
            <div
              key={item.order}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-bold text-slate-950">{item.order}</p>
                <p className="mt-1 text-sm text-slate-500">{item.customer}</p>
              </div>

              <div className="text-sm">
                <p className="font-semibold text-slate-950">{item.rider}</p>
                <p className="mt-1 text-slate-500">Assigned rider</p>
              </div>

              <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-bold text-slate-950">Delivery Zones</h3>
        <p className="mt-1 text-sm text-slate-500">
          Later this section can connect with Google Maps and zone polygons.
        </p>

        <div className="mt-5 flex h-72 items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-400">
          Map Preview
        </div>

        <button className="mt-5 w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700">
          Configure Zones
        </button>
      </aside>
    </div>
  );
}
