import { useEffect, useState } from "react";
import { orderService } from "../../services/orderService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import OrderStatus from "../../components/orders/OrderStatus.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function DeliveryManagement() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getAdminDeliveries()
      .then(setDeliveries)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading deliveries..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">Delivery Fleet & Trips</h1>
        <p className="text-sm text-muted">Live delivery assignments and rider payouts</p>
      </div>

      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="px-5 py-3">Order #</th>
                <th className="px-5 py-3">Restaurant</th>
                <th className="px-5 py-3">Delivery Partner</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Partner Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-muted">
                    No delivery records yet.
                  </td>
                </tr>
              ) : (
                deliveries.map((d) => (
                  <tr key={d._id}>
                    <td className="px-5 py-3.5 font-semibold text-primary">
                      {d.order?.orderNumber}
                    </td>
                    <td className="px-5 py-3.5">{d.restaurant?.name}</td>
                    <td className="px-5 py-3.5">
                      {d.deliveryPartner ? d.deliveryPartner.name : "Unassigned"}
                    </td>
                    <td className="px-5 py-3.5">
                      <OrderStatus status={d.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-success">
                      {formatCurrency(d.partnerEarning)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
