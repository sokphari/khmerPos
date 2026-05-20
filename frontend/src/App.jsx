import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  Store,
  Truck,
  CreditCard,
  Users,
  Settings,
} from "lucide-react";

const stats = [
  { label: "Today Sales", value: "$0.00" },
  { label: "Orders", value: "0" },
  { label: "Active Vendors", value: "0" },
  { label: "Low Stock", value: "0" },
];

const modules = [
  {
    title: "POS",
    description: "Create dine-in, takeaway, and delivery orders.",
    icon: ShoppingCart,
  },
  {
    title: "Inventory",
    description: "Track stock in, stock out, and low stock alerts.",
    icon: Boxes,
  },
  {
    title: "Vendors",
    description: "Manage multi-vendor marketplace stores.",
    icon: Store,
  },
  {
    title: "Delivery",
    description: "Assign riders and track hyperlocal deliveries.",
    icon: Truck,
  },
  {
    title: "Payments",
    description: "Cash, card, wallet, and Bakong QR payments.",
    icon: CreditCard,
  },
  {
    title: "Customers",
    description: "Customer profiles, order history, and loyalty.",
    icon: Users,
  },
];

function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed left-0 top-0 hidden h-screen w-72 border-r border-slate-200 bg-white p-6 lg:block">
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-slate-900">KhmerPOS</h1>
          <p className="mt-1 text-sm text-slate-500">
            POS + Hyperlocal Commerce
          </p>
        </div>

        <nav className="space-y-2">
          <a className="flex items-center gap-3 rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">
            <LayoutDashboard size={18} />
            Dashboard
          </a>
          <a className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <ShoppingCart size={18} />
            POS Orders
          </a>
          <a className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <Boxes size={18} />
            Inventory
          </a>
          <a className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <Store size={18} />
            Vendors
          </a>
          <a className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <Truck size={18} />
            Delivery
          </a>
          <a className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <Settings size={18} />
            Settings
          </a>
        </nav>
      </aside>

      <main className="lg:pl-72">
        <header className="border-b border-slate-200 bg-white px-6 py-5">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Commerce Dashboard
              </h2>
              <p className="text-sm text-slate-500">
                Manage POS, inventory, delivery, vendors, and payments.
              </p>
            </div>

            <button className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
              New POS Order
            </button>
          </div>
        </header>

        <section className="mx-auto max-w-7xl p-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-medium text-slate-500">
                  {item.label}
                </p>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white shadow-sm">
            <h3 className="text-2xl font-bold">
              Build your scalable POS and hyperlocal marketplace
            </h3>
            <p className="mt-2 max-w-3xl text-blue-100">
              Start with restaurant POS, inventory, and Bakong QR payments.
              Then expand into delivery, multi-vendor marketplace, grocery,
              pharmacy, and SaaS store builder.
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {modules.map((module) => {
              const Icon = module.icon;

              return (
                <div
                  key={module.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Icon size={22} />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900">
                    {module.title}
                  </h4>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {module.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
