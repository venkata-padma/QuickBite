import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bike, CheckCircle2, DollarSign, PackageCheck } from "lucide-react";
import { orderService } from "../../services/orderService.js";
import { authService } from "../../services/authService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function DeliveryDashboard() {
  const { user, setUser } = useAuth();
  const { showToast } = useNotifications();
  const [stats, setStats] = useState({ completedDeliveries: 0, totalEarnings: 0 });
  const [activeCount, setActiveCount] = useState(0);
  const [availableCount, setAvailableCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [myData, avail] = await Promise.all([
          orderService.getMyDeliveries("active"),
          orderService.getAvailableDeliveries(),
        ]);
        setStats(myData.stats || { completedDeliveries: 0, totalEarnings: 0 });
        setActiveCount(myData.deliveries?.length || 0);
        setAvailableCount(avail?.length || 0);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const isAvailable = user?.deliveryProfile?.isAvailable ?? true;

  const toggleAvailability = async () => {
    setToggling(true);
    try {
      const res = await authService.updateProfile({ isAvailable: !isAvailable });
      setUser(res.user);
      showToast(
        !isAvailable ? "You are now Online for deliveries" : "You are now Offline",
        "info"
      );
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <Loader label="Loading delivery partner dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-charcoal">
            Delivery Partner Hub
          </h1>
          <p className="text-sm text-muted mt-1">
            Vehicle: {user?.deliveryProfile?.vehicleType || "Bike"}{" "}
            {user?.deliveryProfile?.vehicleNumber ? `• ${user.deliveryProfile.vehicleNumber}` : ""}
          </p>
        </div>

        <Button
          variant={isAvailable ? "success" : "outline"}
          loading={toggling}
          onClick={toggleAvailability}
        >
          {isAvailable ? "Online • Accepting Requests" : "Offline • Go Online"}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Available Requests",
            value: availableCount,
            icon: Bike,
            color: "text-primary",
          },
          {
            label: "Active Deliveries",
            value: activeCount,
            icon: PackageCheck,
            color: "text-secondary",
          },
          {
            label: "Completed",
            value: stats.completedDeliveries,
            icon: CheckCircle2,
            color: "text-success",
          },
          {
            label: "Total Earnings",
            value: formatCurrency(stats.totalEarnings),
            icon: DollarSign,
            color: "text-success",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-border rounded-2xl p-5 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-muted">{card.label}</p>
                <p className="font-heading text-2xl font-bold text-charcoal mt-1">
                  {card.value}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-cream flex items-center justify-center">
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-3">
          <h2 className="font-heading text-lg font-bold text-charcoal">
            Ready-for-Pickup Requests
          </h2>
          <p className="text-sm text-muted">
            {availableCount} order(s) waiting for a delivery partner right now.
          </p>
          <Link to="/delivery/available">
            <Button>View Available Requests</Button>
          </Link>
        </div>

        <div className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-3">
          <h2 className="font-heading text-lg font-bold text-charcoal">Active Delivery</h2>
          <p className="text-sm text-muted">
            Manage pickup, out-for-delivery, and doorstep handover updates.
          </p>
          <Link to="/delivery/active">
            <Button variant="outline">Go to Active Delivery</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
