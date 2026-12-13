import { useCallback, useEffect, useState } from "react";
import { orderService } from "../../services/orderService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import OrderStatus from "../../components/orders/OrderStatus.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function IncomingOrders() {
  const { socket, showToast } = useNotifications();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderService.getRestaurantOrders({
        status: statusFilter || undefined,
        limit: 30,
      });
      setOrders(data.orders || []);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load orders", "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!socket) return;
    const onNewOrder = (order) => {
      setOrders((prev) => [order, ...prev]);
      showToast(`New order ${order.orderNumber} received!`, "info");
    };
    const onStatusUpdated = (updated) => {
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
    };
    socket.on("order:created", onNewOrder);
    socket.on("order:status_updated", onStatusUpdated);
    return () => {
      socket.off("order:created", onNewOrder);
      socket.off("order:status_updated", onStatusUpdated);
    };
  }, [socket, showToast]);

  const handleTransition = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const updated = await orderService.updateOrderStatus(orderId, { status: nextStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
      showToast(`Order updated to ${nextStatus.replaceAll("_", " ")}`, "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Status update failed", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <Loader label="Loading incoming kitchen orders..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-charcoal">Incoming Orders</h1>
          <p className="text-sm text-muted">Accept, prepare, and dispatch orders in real time</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-border bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PREPARING">Preparing</option>
          <option value="READY_FOR_PICKUP">Ready for Pickup</option>
          <option value="DELIVERED">Delivered</option>
        </select>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-border rounded-2xl p-10 text-center text-muted">
          No orders in this view right now.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white border border-border rounded-2xl p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <p className="text-xs font-semibold text-primary">{order.orderNumber}</p>
                  <h3 className="font-heading text-base font-bold text-charcoal">
                    {order.customer?.name} • {order.customer?.phone || order.deliveryAddress?.phone}
                  </h3>
                  <p className="text-xs text-muted">
                    {new Date(order.createdAt).toLocaleString()} •{" "}
                    {order.paymentMethod} ({order.paymentStatus})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <OrderStatus status={order.status} />
                  <span className="font-heading text-base font-bold text-charcoal">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-sm">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {item.quantity} × <strong>{item.name}</strong>
                    </span>
                    <span className="text-muted">{formatCurrency(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
                {order.status === "PENDING" && (
                  <>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={updatingId === order._id}
                      onClick={() => handleTransition(order._id, "REJECTED")}
                    >
                      Reject
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      loading={updatingId === order._id}
                      onClick={() => handleTransition(order._id, "CONFIRMED")}
                    >
                      Accept Order
                    </Button>
                  </>
                )}
                {order.status === "CONFIRMED" && (
                  <Button
                    size="sm"
                    loading={updatingId === order._id}
                    onClick={() => handleTransition(order._id, "PREPARING")}
                  >
                    Start Preparing
                  </Button>
                )}
                {order.status === "PREPARING" && (
                  <Button
                    variant="success"
                    size="sm"
                    loading={updatingId === order._id}
                    onClick={() => handleTransition(order._id, "READY_FOR_PICKUP")}
                  >
                    Mark Ready for Pickup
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
