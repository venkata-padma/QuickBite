import { useEffect, useState } from "react";
import { DollarSign, ShoppingBag, Store, Users } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { orderService } from "../../services/orderService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import OrderStatus from "../../components/orders/OrderStatus.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getAdminStats()
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading platform analytics..." />;

  const summary = stats?.summary || {};
  const series = stats?.revenueSeries || [];
  const recentOrders = stats?.recentOrders || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-charcoal">
          Platform Overview
        </h1>
        <p className="text-sm text-muted mt-1">
          Monitor users, restaurants, order volume, and commission revenue
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Users",
            value: summary.totalUsers || 0,
            sub: `${summary.totalCustomers || 0} customers • ${summary.totalPartners || 0} riders`,
            icon: Users,
            color: "text-primary",
          },
          {
            label: "Restaurants",
            value: summary.totalRestaurants || 0,
            sub: `${summary.pendingRestaurants || 0} pending approval`,
            icon: Store,
            color: "text-secondary",
          },
          {
            label: "Total Orders",
            value: summary.totalOrders || 0,
            sub: `${summary.deliveredOrders || 0} delivered`,
            icon: ShoppingBag,
            color: "text-charcoal",
          },
          {
            label: "Platform Commission",
            value: formatCurrency(summary.platformCommission),
            sub: `Gross ${formatCurrency(summary.grossRevenue)}`,
            icon: DollarSign,
            color: "text-success",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-border rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted">{card.label}</p>
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <p className="font-heading text-2xl font-bold text-charcoal mt-2">{card.value}</p>
              <p className="text-xs text-muted mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-charcoal mb-4">
          7-Day Gross Revenue & Commission
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8DDCE" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#77736C" }} />
              <YAxis tick={{ fontSize: 12, fill: "#77736C" }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#B94E32"
                fill="#B94E32"
                fillOpacity={0.18}
              />
              <Area
                type="monotone"
                dataKey="commission"
                stroke="#397653"
                fill="#397653"
                fillOpacity={0.22}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-heading text-lg font-bold text-charcoal">Recent Platform Orders</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Restaurant</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentOrders.map((o) => (
                <tr key={o._id}>
                  <td className="px-5 py-3 font-semibold text-primary">{o.orderNumber}</td>
                  <td className="px-5 py-3">{o.customer?.name}</td>
                  <td className="px-5 py-3">{o.restaurant?.name}</td>
                  <td className="px-5 py-3">
                    <OrderStatus status={o.status} />
                  </td>
                  <td className="px-5 py-3 text-right font-semibold">
                    {formatCurrency(o.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
