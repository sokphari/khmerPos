import {
  ShoppingCart,
  Boxes,
  Store,
  Truck,
  CreditCard,
  Users,
} from "lucide-react";
import StatCard from "../components/ui/StatCard";

const stats = [
  { label: "Today Sales", value: "$0.00", description: "Total POS and online sales today" },
  { label: "Orders", value: "0", description: "Dine-in, takeaway, and delivery" },
  { label: "Active Vendors", value: "0", description: "Restaurants, grocery, pharmacy, stores" },
  { label: "Low Stock", value: "0", description: "Products requiring inventory attention" },
];

const modules = [
  {
    title: "Restaurant POS",
    description: "Create orders, manage tables, split bills, print invoices, and send KOT to kitchen.",
    icon: ShoppingCart,
  },
  {
    title: "Inventory Control",
    description: "Track stock in/out, low stock alerts, stock adjustment, and movement history.",
    icon: Boxes,
  },
  {
    title: "Multi-Vendor Marketplace",
    description: "Onboard vendors, manage storefronts, commissions, payouts, and marketplace products.",
    icon: Store,
  },
  {
    title: "Hyperlocal Delivery",
    description: "Assign riders, manage zones, calculate delivery fees, and track delivery status.",
    icon: Truck,
  },
  {
    title: "Payments",
    description: "Support cash, card, wallet, and Bakong QR payment flow with transaction history.",
    icon: CreditCard,
  },
  {
    title: "Customers",
    description: "Manage customer profiles, addresses, order history, reviews, and loyalty points.",
    icon: Users,
  },
];

export default function DashboardPage() {
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <StatCard
            key={item.label}
            label={item.label}
            value={item.value}
            description={item.description}
          />
        ))}
      </div>

      <div className="mt-8 rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-100">
          Scalable Commerce OS
        </p>
        <h3 className="mt-3 text-2xl font-bold">
          Build POS first, then expand into delivery and multi-vendor marketplace.
        </h3>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-blue-100">
          KhmerPOS should start with restaurant POS, inventory, payments, and admin reports.
          After that, you can safely add vendors, delivery riders, grocery, pharmacy, and SaaS store builder modules.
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
              <h4 className="text-lg font-bold text-slate-950">
                {module.title}
              </h4>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {module.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
