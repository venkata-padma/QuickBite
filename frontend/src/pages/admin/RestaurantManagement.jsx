import { useCallback, useEffect, useState } from "react";
import { orderService } from "../../services/orderService.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function RestaurantManagement() {
  const { showToast } = useNotifications();
  const [restaurants, setRestaurants] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    try {
      const list = await orderService.getAdminRestaurants(
        filter ? { approved: filter } : {}
      );
      setRestaurants(list);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const updateRestaurant = async (id, payload, msg) => {
    try {
      const updated = await orderService.updateAdminRestaurant(id, payload);
      setRestaurants((prev) => prev.map((r) => (r._id === id ? { ...r, ...updated } : r)));
      showToast(msg, "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Update failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-charcoal">Restaurant Management</h1>
          <p className="text-sm text-muted">Approve partner kitchens and manage commissions</p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-border bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Restaurants</option>
          <option value="false">Pending Approval</option>
          <option value="true">Approved</option>
        </select>
      </div>

      {loading ? (
        <Loader label="Loading restaurants..." />
      ) : (
        <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Restaurant</th>
                  <th className="px-5 py-3">Owner</th>
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3">Commission (%)</th>
                  <th className="px-5 py-3">Approval</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {restaurants.map((r) => (
                  <tr key={r._id}>
                    <td className="px-5 py-3.5 font-semibold text-charcoal">{r.name}</td>
                    <td className="px-5 py-3.5 text-muted">{r.owner?.name}</td>
                    <td className="px-5 py-3.5 text-muted">{r.address?.city}</td>
                    <td className="px-5 py-3.5">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        defaultValue={r.commissionRate ?? 15}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== r.commissionRate) {
                            updateRestaurant(
                              r._id,
                              { commissionRate: val },
                              `Commission updated to ${val}%`
                            );
                          }
                        }}
                        className="w-16 rounded-lg border border-border px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          r.isApproved
                            ? "bg-success/10 text-success"
                            : "bg-secondary/15 text-secondary"
                        }`}
                      >
                        {r.isApproved ? "Approved" : "Pending"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      {!r.isApproved ? (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() =>
                            updateRestaurant(r._id, { isApproved: true }, `${r.name} approved`)
                          }
                        >
                          Approve
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updateRestaurant(
                              r._id,
                              { isActive: !r.isActive },
                              r.isActive ? "Restaurant deactivated" : "Restaurant activated"
                            )
                          }
                        >
                          {r.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
