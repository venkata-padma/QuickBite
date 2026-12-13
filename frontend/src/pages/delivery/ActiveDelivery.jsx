import { useEffect, useState } from "react";
import { MapPin, Phone, Store } from "lucide-react";
import { orderService } from "../../services/orderService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import OrderStatus from "../../components/orders/OrderStatus.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function ActiveDelivery() {
  const { showToast } = useNotifications();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadActive = async () => {
    setLoading(true);
    try {
      const data = await orderService.getMyDeliveries("active");
      setDeliveries(data.deliveries || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActive();
  }, []);

  const handleStatusUpdate = async (deliveryId, status) => {
    setUpdatingId(deliveryId);
    try {
      await orderService.updateDeliveryStatus(deliveryId, status);
      showToast(`Delivery marked as ${status.replaceAll("_", " ")}`, "success");
      await loadActive();
    } catch (err) {
      showToast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <Loader label="Loading active deliveries..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">Active Deliveries</h1>
        <p className="text-sm text-muted">Update pickup and drop-off progress</p>
      </div>

      {deliveries.length === 0 ? (
        <div className="bg-white border border-border rounded-2xl p-10 text-center text-muted">
          You have no active deliveries right now. Check Available Requests to accept one.
        </div>
      ) : (
        <div className="space-y-5">
          {deliveries.map((d) => (
            <div key={d._id} className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="text-xs font-semibold text-primary">{d.order?.orderNumber}</p>
                  <h3 className="font-heading text-lg font-bold text-charcoal">
                    {d.pickupAddress?.name} → {d.dropoffAddress?.fullName}
                  </h3>
                  <p className="text-xs text-muted mt-0.5">
                    Payment: {d.order?.paymentMethod} ({d.order?.paymentStatus}) • Collect{" "}
                    {d.order?.paymentMethod === "COD"
                      ? formatCurrency(d.order?.totalAmount)
                      : "₹0 (Prepaid)"}
                  </p>
                </div>
                <OrderStatus status={d.status} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-cream/60 border border-border space-y-1">
                  <p className="font-semibold text-charcoal flex items-center gap-1.5">
                    <Store className="w-4 h-4 text-primary" /> Pickup Restaurant
                  </p>
                  <p className="text-xs text-muted">
                    {d.pickupAddress?.street}, {d.pickupAddress?.city}
                  </p>
                  {d.pickupAddress?.phone && (
                    <p className="text-xs text-charcoal inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {d.pickupAddress.phone}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-cream/60 border border-border space-y-1">
                  <p className="font-semibold text-charcoal flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-success" /> Customer Drop-off
                  </p>
                  <p className="text-xs text-muted">
                    {d.dropoffAddress?.street}
                    {d.dropoffAddress?.apartment ? `, ${d.dropoffAddress.apartment}` : ""},{" "}
                    {d.dropoffAddress?.city}
                  </p>
                  <p className="text-xs text-charcoal inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> {d.dropoffAddress?.phone}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                {d.status === "ASSIGNED" && (
                  <Button
                    loading={updatingId === d._id}
                    onClick={() => handleStatusUpdate(d._id, "PICKED_UP")}
                  >
                    Mark Picked Up
                  </Button>
                )}
                {d.status === "PICKED_UP" && (
                  <Button
                    variant="secondary"
                    loading={updatingId === d._id}
                    onClick={() => handleStatusUpdate(d._id, "OUT_FOR_DELIVERY")}
                  >
                    Start Out for Delivery
                  </Button>
                )}
                {d.status === "OUT_FOR_DELIVERY" && (
                  <Button
                    variant="success"
                    loading={updatingId === d._id}
                    onClick={() => handleStatusUpdate(d._id, "DELIVERED")}
                  >
                    Mark Delivered
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
