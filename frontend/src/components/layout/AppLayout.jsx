import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  ClipboardList,
  Boxes,
  Store,
  Truck,
  CreditCard,
  Settings,
  Menu,
  X,
  LogOut,
  PackageSearch,
  Tags,
  Building2,
  MapPin,
  Users,
  FileText,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

const navigation = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, roles: ["super_admin", "admin", "manager", "cashier", "inventory_staff", "delivery_manager", "vendor_manager", "support"] },
  { label: "POS", href: "/pos", icon: ShoppingCart, roles: ["super_admin", "admin", "manager", "cashier"] },
  { label: "Orders", href: "/orders", icon: ClipboardList, roles: ["super_admin", "admin", "manager", "cashier"] },
  { label: "Businesses", href: "/businesses", icon: Building2, roles: ["super_admin", "admin"] },
  { label: "Branches", href: "/branches", icon: MapPin, roles: ["super_admin", "admin"] },
  { label: "Products", href: "/products", icon: PackageSearch, roles: ["super_admin", "admin", "manager", "inventory_staff", "vendor_manager"] },
  { label: "Categories", href: "/categories", icon: Tags, roles: ["super_admin", "admin", "manager", "inventory_staff", "vendor_manager"] },
  { label: "Inventory", href: "/inventory", icon: Boxes, roles: ["super_admin", "admin", "manager", "inventory_staff"] },
  { label: "Purchases", href: "/purchases", icon: FileText, roles: ["super_admin", "admin", "manager", "inventory_staff", "vendor_manager"] },
  { label: "Customers", href: "/customers", icon: Users, roles: ["super_admin", "admin", "manager", "cashier", "support"] },
  { label: "Staff", href: "/staff", icon: Users, roles: ["super_admin", "admin"] },
  { label: "Vendors", href: "/vendors", icon: Store, roles: ["super_admin", "admin", "manager", "vendor_manager"] },
  { label: "Delivery", href: "/delivery", icon: Truck, roles: ["super_admin", "admin", "manager", "delivery_manager"] },
  { label: "Payments", href: "/payments", icon: CreditCard, roles: ["super_admin", "admin", "manager", "cashier"] },
  { label: "Expenses", href: "/expenses", icon: FileText, roles: ["super_admin", "admin", "manager"] },
  { label: "Reports", href: "/reports", icon: FileText, roles: ["super_admin", "admin", "manager"] },
  { label: "Settings", href: "/settings", icon: Settings, roles: ["super_admin", "admin"] },
];

const pageTitles = {
  "/": { title: "Commerce Dashboard", subtitle: "Monitor POS, sales, delivery, vendors, and inventory." },
  "/pos": { title: "Restaurant POS", subtitle: "Create dine-in, takeaway, and delivery POS orders." },
  "/orders": { title: "Order Management", subtitle: "View orders, update statuses, print receipt, and print KOT." },
  "/businesses": { title: "Business Management", subtitle: "Manage companies, restaurants, and future SaaS tenants." },
  "/branches": { title: "Branch Management", subtitle: "Manage physical branches, stores, and operating locations." },
  "/products": { title: "Product Management", subtitle: "Manage products, prices, images, and stock setup." },
  "/categories": { title: "Category Management", subtitle: "Organize products into POS and marketplace categories." },
  "/inventory": { title: "Inventory Management", subtitle: "Track stock, stock movement, and low-stock products." },
  "/purchases": { title: "Purchases", subtitle: "Manage suppliers, purchase orders, and stock receiving." },
  "/customers": { title: "Customer Management", subtitle: "Manage customer profiles, loyalty points, and order history." },
  "/staff": { title: "Staff Management", subtitle: "Manage admin users, cashiers, managers, and operational roles." },
  "/vendors": { title: "Vendor Management", subtitle: "Manage restaurants, shops, stores, and future marketplace vendors." },
  "/delivery": { title: "Hyperlocal Delivery", subtitle: "Assign riders and monitor delivery order statuses." },
  "/payments": { title: "Payments", subtitle: "Manage cash, card, Bakong QR, and payment transactions." },
  "/expenses": { title: "Expenses", subtitle: "Manage costs, profit/loss, and business spending." },
  "/reports": { title: "Reports Dashboard", subtitle: "Analyze sales, products, payments, delivery, and inventory alerts." },
  "/settings": { title: "System Settings", subtitle: "Configure platform, business, branch, and marketplace settings." },
};

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const role = user?.role || "cashier";
  const allowedNavigation = navigation.filter((item) => item.roles.includes(role));

  return (
    <div className="flex h-full flex-col">
      <div className="mb-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-lg font-black text-white">
          KP
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-950">KhmerPOS</h1>
        <p className="mt-1 text-sm text-slate-500">POS + Hyperlocal Commerce</p>
      </div>

      <nav className="space-y-1 overflow-y-auto pr-1">
        {allowedNavigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.href === "/"}
              onClick={onNavigate}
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

      <div className="mt-auto space-y-4 pt-4">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm font-black text-slate-950">{user?.name}</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">Role: {role}</p>
        </div>

        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const location = useLocation();
  const currentPage = pageTitles[location.pathname] || pageTitles["/"];
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-72 border-r border-slate-200 bg-white p-6 lg:block">
        <SidebarContent />
      </aside>

      {isMobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close sidebar overlay"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setIsMobileOpen(false)}
          />
          <aside className="relative h-full w-80 max-w-[85vw] bg-white p-6 shadow-2xl">
            <button
              onClick={() => setIsMobileOpen(false)}
              className="absolute right-4 top-4 rounded-xl border border-slate-200 p-2 text-slate-700"
            >
              <X size={18} />
            </button>
            <SidebarContent onNavigate={() => setIsMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <main className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <button
                onClick={() => setIsMobileOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"
              >
                <Menu size={20} />
              </button>

              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold text-slate-950">
                  {currentPage.title}
                </h2>
                <p className="hidden text-sm text-slate-500 sm:block">
                  {currentPage.subtitle}
                </p>
              </div>
            </div>

            <NavLink
              to="/pos"
              className="hidden rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 sm:block"
            >
              New POS Order
            </NavLink>
          </div>
        </header>

        <section className="mx-auto max-w-7xl p-5">
          <Outlet />
        </section>
      </main>
    </div>
  );
}