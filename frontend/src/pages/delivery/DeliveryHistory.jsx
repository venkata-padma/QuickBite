import { useEffect, useState } from "react";
import { orderService } from "../../services/orderService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import Loader from "../../components/common/Loader.jsx";
import OrderStatus from "../../components/orders/OrderStatus.jsx";

export default function DeliveryHistory() {
  const [deliveries, setDeliveries] = useState([]);
  const [stats, setStats] = useState({ completedDeliveries: 0, totalEarnings: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getMyDeliveries("history")
      .then((data) => {
        setDeliveries(data.deliveries || []);
        setStats(data.stats || { completedDeliveries: 0, totalEarnings: 0 });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading delivery history..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-charcoal">Delivery History</h1>
          <p className="text-sm text-muted">
            {stats.completedDeliveries} completed • Total Earnings:{" "}
            <strong className="text-success">{formatCurrency(stats.totalEarnings)}</strong>
          </p>
        </div>
      </div>

      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="px-5 py-3.5">Order</th>
              <th className="px-5 py-3.5">Restaurant</th>
              <th className="px-5 py-3.5">Delivered At</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Earning</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {deliveries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  No completed deliveries yet.
                </td>
              </tr>
            ) : (
              deliveries.map((d) => (
                <tr key={d._id}>
                  <td className="px-5 py-3.5 font-semibold text-primary">
                    {d.order?.orderNumber}
                  </td>
                  <td className="px-5 py-3.5 text-charcoal">{d.restaurant?.name}</td>
                  <td className="px-5 py-3.5 text-muted">
                    {d.deliveredAt ? new Date(d.deliveredAt).toLocaleString() : "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <OrderStatus status={d.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-success">
                    {formatCurrency(d.partnerEarning)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
