import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  Store,
  Truck,
  CreditCard,
  Settings,
  Menu,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "POS Orders", href: "/pos", icon: ShoppingCart },
  { label: "Inventory", href: "/inventory", icon: Boxes },
  { label: "Vendors", href: "/vendors", icon: Store },
  { label: "Delivery", href: "/delivery", icon: Truck },
  { label: "Payments", href: "/payments", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Settings },
];

const pageTitles = {
  "/": {
    title: "Commerce Dashboard",
    subtitle: "Monitor POS, sales, delivery, vendors, and inventory.",
  },
  "/pos": {
    title: "POS Orders",
    subtitle: "Create and manage dine-in, takeaway, and delivery orders.",
  },
  "/inventory": {
    title: "Inventory Management",
    subtitle: "Track stock, stock movement, and low-stock products.",
  },
  "/vendors": {
    title: "Vendor Management",
    subtitle: "Manage restaurants, shops, stores, and future marketplace vendors.",
  },
  "/delivery": {
    title: "Hyperlocal Delivery",
    subtitle: "Assign riders and monitor delivery order statuses.",
  },
  "/payments": {
    title: "Payments",
    subtitle: "Manage cash, card, Bakong QR, and payment transactions.",
  },
  "/settings": {
    title: "System Settings",
    subtitle: "Configure platform, business, branch, and marketplace settings.",
  },
};

export default function AppLayout() {
  const location = useLocation();
  const currentPage = pageTitles[location.pathname] || pageTitles["/"];

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-72 border-r border-slate-200 bg-white p-6 lg:block">
        <div className="mb-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-lg font-black text-white">
            KP
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-950">KhmerPOS</h1>
          <p className="mt-1 text-sm text-slate-500">
            POS + Hyperlocal Commerce
          </p>
        </div>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.href}
                to={item.href}
                end={item.href === "/"}
                className={({ isActive }) =>
                  [
                    "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition",
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
                  ].join(" ")
                }
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="absolute bottom-6 left-6 right-6 rounded-2xl bg-slate-950 p-5 text-white">
          <p className="text-sm font-semibold">Production Roadmap</p>
          <p className="mt-2 text-xs leading-5 text-slate-300">
            Start with POS and inventory. Then expand into delivery,
            multi-vendor marketplace, grocery, pharmacy, and SaaS stores.
          </p>
        </div>
      </aside>

      <main className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <div className="flex items-center gap-4">
              <button className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden">
                <Menu size={20} />
              </button>

              <div>
                <h2 className="text-xl font-bold text-slate-950">
                  {currentPage.title}
                </h2>
                <p className="text-sm text-slate-500">{currentPage.subtitle}</p>
              </div>
            </div>

            <button className="hidden rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 sm:block">
              New POS Order
            </button>
          </div>
        </header>

        <section className="mx-auto max-w-7xl p-5">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
