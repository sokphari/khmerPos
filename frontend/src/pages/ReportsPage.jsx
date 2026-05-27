import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../lib/api";
import LoadingCard from "../components/ui/LoadingCard";
import ErrorAlert from "../components/ui/ErrorAlert";
import EmptyState from "../components/ui/EmptyState";

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) return "N/A";
  return new Date(value).toLocaleString();
}

function numberValue(value) {
  return Number(value || 0);
}

export default function ReportsPage() {
  const [days, setDays] = useState("7");
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReport(selectedDays = days) {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiRequest(`/admin/reports/overview?days=${selectedDays}`);
      setReport(response.data);
    } catch (exception) {
      setError(exception.message || "Failed to load reports.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, []);

  const summaryCards = useMemo(() => {
    const summary = report?.summary || {};

    return [
      {
        label: "Gross Sales",
        value: formatMoney(summary.gross_sales),
        description: `${report?.range?.days || 7} day sales`,
      },
      {
        label: "Today Sales",
        value: formatMoney(summary.today_sales),
        description: "Paid sales today",
      },
      {
        label: "Total Orders",
        value: summary.total_orders || 0,
        description: "Orders in selected range",
      },
      {
        label: "Paid Orders",
        value: summary.paid_orders || 0,
        description: "Successfully paid orders",
      },
      {
        label: "Unpaid Orders",
        value: summary.unpaid_orders || 0,
        description: "Need payment follow-up",
      },
      {
        label: "Low Stock",
        value: summary.low_stock_items || 0,
        description: "Products requiring restock",
      },
      {
        label: "Active Deliveries",
        value: summary.active_deliveries || 0,
        description: "Assigned or picked up",
      },
      {
        label: "Available Riders",
        value: summary.available_riders || 0,
        description: "Ready for assignment",
      },
    ];
  }, [report]);

  function handleDaysChange(event) {
    const selectedDays = event.target.value;
    setDays(selectedDays);
    loadReport(selectedDays);
  }

  if (isLoading) {
    return <LoadingCard message="Loading reports..." />;
  }

  return (
    <div className="space-y-6">
      {error ? <ErrorAlert message={error} onRetry={() => loadReport()} /> : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-950">
              Reports Dashboard
            </h3>
            <p className="text-sm text-slate-500">
              Sales, orders, products, payments, delivery, and stock alerts.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Range: {formatDate(report?.range?.start_date)} →{" "}
              {formatDate(report?.range?.end_date)}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={days}
              onChange={handleDaysChange}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
            >
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>

            <button
              onClick={() => loadReport()}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-semibold text-slate-500">{card.label}</p>
            <p className="mt-2 text-3xl font-black text-slate-950">
              {card.value}
            </p>
            <p className="mt-2 text-xs text-slate-400">{card.description}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h3 className="text-lg font-bold text-slate-950">Daily Sales</h3>
            <p className="text-sm text-slate-500">
              Orders and paid sales by day.
            </p>
          </div>

          {!report?.daily_sales?.length ? (
            <div className="p-5">
              <EmptyState
                title="No daily sales yet"
                description="Create paid POS orders to see daily sales."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Orders</th>
                    <th className="px-5 py-4 text-right">Paid Sales</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {report.daily_sales.map((item) => (
                    <tr key={item.report_date}>
                      <td className="px-5 py-4 font-bold text-slate-950">
                        {item.report_date}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {item.total_orders}
                      </td>
                      <td className="px-5 py-4 text-right font-bold text-slate-950">
                        {formatMoney(item.paid_sales)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h3 className="text-lg font-bold text-slate-950">Top Products</h3>
            <p className="text-sm text-slate-500">
              Best-selling products by quantity.
            </p>
          </div>

          {!report?.top_products?.length ? (
            <div className="p-5">
              <EmptyState
                title="No product sales yet"
                description="Create POS orders to see top products."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">Qty Sold</th>
                    <th className="px-5 py-4 text-right">Sales</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {report.top_products.map((item) => (
                    <tr key={`${item.product_id}-${item.product_name}`}>
                      <td className="px-5 py-4 font-bold text-slate-950">
                        {item.product_name}
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {numberValue(item.total_qty).toFixed(3)}
                      </td>
                      <td className="px-5 py-4 text-right font-bold text-slate-950">
                        {formatMoney(item.total_sales)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h3 className="text-lg font-bold text-slate-950">
              Payment Methods
            </h3>
            <p className="text-sm text-slate-500">
              Payment method performance.
            </p>
          </div>

          {!report?.payment_methods?.length ? (
            <div className="p-5">
              <EmptyState
                title="No payments yet"
                description="Paid orders will appear here by method."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {report.payment_methods.map((payment) => (
                <div
                  key={payment.payment_method}
                  className="flex items-center justify-between gap-4 p-5"
                >
                  <div>
                    <p className="font-bold text-slate-950">
                      {payment.payment_method}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {payment.total_count} transactions
                    </p>
                  </div>

                  <p className="text-lg font-black text-blue-700">
                    {formatMoney(payment.total_amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <h3 className="text-lg font-bold text-slate-950">
              Low Stock Alerts
            </h3>
            <p className="text-sm text-slate-500">
              Products that need restocking.
            </p>
          </div>

          {!report?.low_stock_items?.length ? (
            <div className="p-5">
              <EmptyState
                title="No low stock items"
                description="Inventory stock is currently healthy."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {report.low_stock_items.map((stock) => (
                <div
                  key={stock.id}
                  className="flex items-center justify-between gap-4 p-5"
                >
                  <div>
                    <p className="font-bold text-slate-950">
                      {stock.product?.name || "Unknown product"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {stock.branch?.name || "No branch"} • Threshold{" "}
                      {numberValue(stock.low_stock_threshold).toFixed(3)}
                    </p>
                  </div>

                  <p className="text-lg font-black text-red-700">
                    {numberValue(stock.available_qty).toFixed(3)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h3 className="text-lg font-bold text-slate-950">Recent Orders</h3>
          <p className="text-sm text-slate-500">
            Latest POS orders for quick monitoring.
          </p>
        </div>

        {!report?.recent_orders?.length ? (
          <div className="p-5">
            <EmptyState
              title="No recent orders"
              description="Orders will appear here after POS checkout."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4 text-right">Total</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {report.recent_orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-950">
                        {order.order_number}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(order.created_at)}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {order.customer?.name || order.customer_name || "Walk-in"}
                    </td>

                    <td className="px-5 py-4 font-bold text-slate-950">
                      {order.items?.length || 0}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {order.status}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {order.payment_status}
                    </td>

                    <td className="px-5 py-4 text-right font-black text-slate-950">
                      {formatMoney(order.grand_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}