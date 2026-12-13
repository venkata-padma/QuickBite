import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { restaurantService } from "../../services/restaurantService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import Loader from "../../components/common/Loader.jsx";

export default function SalesReports() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restaurantService
      .getOwnerAnalytics()
      .then(setAnalytics)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Generating sales reports..." />;

  const summary = analytics?.summary || {};
  const dailySales = analytics?.dailySales || [];
  const topFoods = analytics?.topFoods || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">Sales & Order Reports</h1>
        <p className="text-sm text-muted">7-day revenue trend and best-selling menu items</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-border rounded-2xl p-5">
          <p className="text-xs text-muted">Gross Item Sales</p>
          <p className="font-heading text-2xl font-bold text-charcoal mt-1">
            {formatCurrency(summary.grossSales)}
          </p>
        </div>
        <div className="bg-white border border-border rounded-2xl p-5">
          <p className="text-xs text-muted">Net Kitchen Earnings</p>
          <p className="font-heading text-2xl font-bold text-success mt-1">
            {formatCurrency(summary.totalRevenue)}
          </p>
        </div>
        <div className="bg-white border border-border rounded-2xl p-5">
          <p className="text-xs text-muted">Completed Deliveries</p>
          <p className="font-heading text-2xl font-bold text-primary mt-1">
            {summary.deliveredOrders || 0}
          </p>
        </div>
      </div>

      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-charcoal mb-4">
          Daily Net Earnings (Last 7 Days)
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailySales}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8DDCE" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#77736C" }} />
              <YAxis tick={{ fontSize: 12, fill: "#77736C" }} />
              <Tooltip />
              <Bar dataKey="revenue" fill="#B94E32" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-charcoal mb-4">Top Ordered Dishes</h2>
        {topFoods.length === 0 ? (
          <p className="text-sm text-muted">No order history yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {topFoods.map((food) => (
              <div key={food._id} className="py-3 flex items-center justify-between text-sm">
                <span className="font-semibold text-charcoal">{food.name}</span>
                <span className="text-muted">
                  {food.totalOrdered} ordered • {formatCurrency(food.price)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
