import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Store } from "lucide-react";
import { orderService } from "../../services/orderService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function AvailableDeliveries() {
  const { socket, showToast } = useNotifications();
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadAvailable = useCallback(async () => {
    setLoading(true);
    try {
      const list = await orderService.getAvailableDeliveries();
      setDeliveries(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAvailable();
  }, [loadAvailable]);

  useEffect(() => {
    if (!socket) return;
    const onNew = () => {
      loadAvailable();
      showToast("New delivery request available!", "info");
    };
    socket.on("delivery:available", onNew);
    return () => socket.off("delivery:available", onNew);
  }, [socket, loadAvailable, showToast]);

  const handleAccept = async (id) => {
    setBusyId(id);
    try {
      await orderService.acceptDelivery(id);
      showToast("Delivery accepted! Head to restaurant for pickup.", "success");
      navigate("/delivery/active");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not accept delivery", "error");
      await loadAvailable();
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id) => {
    setBusyId(id);
    try {
      await orderService.rejectDelivery(id);
      setDeliveries((prev) => prev.filter((d) => d._id !== id));
      showToast("Request declined", "info");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Loader label="Checking available delivery requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">Available Deliveries</h1>
        <p className="text-sm text-muted">Orders ready for pickup near you</p>
      </div>

      {deliveries.length === 0 ? (
        <div className="bg-white border border-border rounded-2xl p-10 text-center text-muted">
          No delivery requests available at the moment. New requests appear automatically.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {deliveries.map((d) => (
            <div key={d._id} className="bg-white border border-border rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between border-b border-border pb-3">
                <div>
                  <p className="text-xs font-semibold text-primary">{d.order?.orderNumber}</p>
                  <h3 className="font-heading text-base font-bold text-charcoal">
                    {d.pickupAddress?.name || d.restaurant?.name}
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-success/10 text-success text-xs font-bold">
                  Earn {formatCurrency(d.partnerEarning)}
                </span>
              </div>

              <div className="space-y-2 text-xs text-muted">
                <p className="flex items-start gap-2">
                  <Store className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-charcoal">Pickup:</strong> {d.pickupAddress?.street},{" "}
                    {d.pickupAddress?.city}
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-charcoal">Drop-off:</strong>{" "}
                    {d.dropoffAddress?.street}, {d.dropoffAddress?.city}
                  </span>
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busyId === d._id}
                  onClick={() => handleReject(d._id)}
                >
                  Decline
                </Button>
                <Button
                  size="sm"
                  loading={busyId === d._id}
                  onClick={() => handleAccept(d._id)}
                >
                  Accept Delivery
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
