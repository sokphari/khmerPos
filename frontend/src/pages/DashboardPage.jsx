import { useEffect, useState } from "react";
import {
  ShoppingCart,
  Boxes,
  Store,
  Truck,
  CreditCard,
  Users,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import StatCard from "../components/ui/StatCard";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";

const modules = [
  {
    title: "Restaurant POS",
    description:
      "Create orders, manage tables, split bills, print invoices, and send KOT to kitchen.",
    icon: ShoppingCart,
  },
  {
    title: "Inventory Control",
    description:
      "Track stock in/out, low stock alerts, stock adjustment, and movement history.",
    icon: Boxes,
  },
  {
    title: "Multi-Vendor Marketplace",
    description:
      "Onboard vendors, manage storefronts, commissions, payouts, and marketplace products.",
    icon: Store,
  },
  {
    title: "Hyperlocal Delivery",
    description:
      "Assign riders, manage zones, calculate delivery fees, and track delivery status.",
    icon: Truck,
  },
  {
    title: "Payments",
    description:
      "Support cash, card, wallet, and Bakong QR payment flow with transaction history.",
    icon: CreditCard,
  },
  {
    title: "Customers",
    description:
      "Manage customer profiles, addresses, order history, reviews, and loyalty points.",
    icon: Users,
  },
];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiRequest("/admin/dashboard");
      setStats(response.data.stats);
    } catch (exception) {
      setError(exception.message || "Failed to load dashboard.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (isLoading) {
    return <LoadingCard message="Loading dashboard..." />;
  }

  if (error) {
    return <ErrorAlert message={error} onRetry={loadDashboard} />;
  }

  const cards = [
    {
      label: "Businesses",
      value: stats?.businesses ?? 0,
      description: "Registered businesses",
    },
    {
      label: "Branches",
      value: stats?.branches ?? 0,
      description: "Active operating branches",
    },
    {
      label: "Products",
      value: stats?.products ?? 0,
      description: "POS and marketplace items",
    },
    {
      label: "Low Stock",
      value: stats?.low_stock_items ?? 0,
      description: "Items requiring attention",
    },
  ];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((item) => (
          <StatCard
            key={item.label}
            label={item.label}
            value={item.value}
            description={item.description}
          />
        ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <StatCard
          label="Categories"
          value={stats?.categories ?? 0}
          description="Product and menu categories"
        />
        <StatCard
          label="Stock Movements"
          value={stats?.stock_movements ?? 0}
          description="Stock in, stock out, and adjustments"
        />
      </div>

      <div className="mt-8 rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-100">
          Scalable Commerce OS
        </p>
        <h3 className="mt-3 text-2xl font-bold">
          POS first. Inventory second. Marketplace later.
        </h3>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-blue-100">
          KhmerPOS is now connected to the Laravel backend dashboard API.
          Next, we will make POS order creation and inventory operations fully dynamic.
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