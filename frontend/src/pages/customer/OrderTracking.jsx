import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bike, MapPin, Phone } from "lucide-react";
import { orderService } from "../../services/orderService.js";
import { paymentService } from "../../services/paymentService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import OrderStatus from "../../components/orders/OrderStatus.jsx";
import OrderTimeline from "../../components/orders/OrderTimeline.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import Modal from "../../components/common/Modal.jsx";

export default function OrderTracking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket, showToast } = useNotifications();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderService.getOrderById(id);
      setOrder(data);
    } catch {
      showToast("Unable to load order details", "error");
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit("join:order", id);

    const handleStatusUpdate = (updated) => {
      if (updated._id === id) {
        setOrder(updated);
      }
    };
    const handlePaymentUpdate = (payload) => {
      if (payload.orderId === id) {
        setOrder((prev) => (prev ? { ...prev, paymentStatus: payload.paymentStatus } : prev));
      }
    };
    const handleAssigned = () => {
      loadOrder();
    };

    socket.on("order:status_updated", handleStatusUpdate);
    socket.on("payment:updated", handlePaymentUpdate);
    socket.on("delivery:assigned", handleAssigned);

    return () => {
      socket.emit("leave:order", id);
      socket.off("order:status_updated", handleStatusUpdate);
      socket.off("payment:updated", handlePaymentUpdate);
      socket.off("delivery:assigned", handleAssigned);
    };
  }, [socket, id, loadOrder]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const updated = await orderService.cancelOrder(order._id, "Cancelled by customer");
      setOrder(updated);
      setConfirmCancelOpen(false);
      showToast("Order cancelled successfully", "info");
    } catch (err) {
      showToast(err.response?.data?.message || "Cannot cancel this order", "error");
    } finally {
      setCancelling(false);
    }
  };

  const handleCompleteSimulatedPayment = async () => {
    setProcessingPayment(true);
    try {
      await paymentService.verifySimulatedPayment({
        orderId: order._id,
        outcome: "SUCCESS",
      });
      await loadOrder();
      showToast("Simulated payment confirmed!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Payment failed", "error");
    } finally {
      setProcessingPayment(false);
    }
  };

  const handlePayWithRazorpay = async () => {
    setProcessingPayment(true);
    try {
      const result = await paymentService.openRazorpayCheckout({
        order,
        prefill: {
          name: order.deliveryAddress?.fullName || "",
          contact: order.deliveryAddress?.phone || "",
        },
      });
      if (result.status === "PAID") {
        await loadOrder();
        showToast("Razorpay payment verified!", "success");
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || err.message || "Razorpay payment failed",
        "error"
      );
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Loader label="Loading live order tracker..." />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-muted mb-4">Order not found.</p>
        <Button onClick={() => navigate("/orders")}>Back to Orders</Button>
      </div>
    );
  }

  const canCancel = ["PENDING", "CONFIRMED"].includes(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate("/orders")}
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-charcoal"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Orders
      </button>

      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-xs font-semibold text-primary">{order.orderNumber}</p>
            <h1 className="font-heading text-2xl font-bold text-charcoal mt-0.5">
              {order.restaurant?.name}
            </h1>
            <p className="text-xs text-muted mt-1">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <OrderStatus status={order.status} />
            {canCancel && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmCancelOpen(true)}
              >
                Cancel Order
              </Button>
            )}
          </div>
        </div>

        <OrderTimeline status={order.status} statusHistory={order.statusHistory} />

        {order.paymentMethod === "SIMULATED" &&
          order.paymentStatus !== "PAID" &&
          !["CANCELLED", "REJECTED"].includes(order.status) && (
            <div className="p-4 rounded-xl bg-cream border border-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-charcoal">
                  Payment Status: {order.paymentStatus}
                </p>
                <p className="text-xs text-muted">
                  Complete your simulated test payment to confirm settlement.
                </p>
              </div>
              <Button
                size="sm"
                loading={processingPayment}
                onClick={handleCompleteSimulatedPayment}
              >
                Complete Test Payment
              </Button>
            </div>
          )}

        {order.paymentMethod === "RAZORPAY" &&
          order.paymentStatus !== "PAID" &&
          !["CANCELLED", "REJECTED"].includes(order.status) && (
            <div className="p-4 rounded-xl bg-cream border border-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-charcoal">
                  Razorpay Payment Status: {order.paymentStatus}
                </p>
                <p className="text-xs text-muted">
                  Complete your Razorpay payment securely to confirm settlement.
                </p>
              </div>
              <Button
                size="sm"
                loading={processingPayment}
                onClick={handlePayWithRazorpay}
              >
                Pay with Razorpay
              </Button>
            </div>
          )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="font-heading text-lg font-bold text-charcoal">Items Ordered</h3>
          <div className="divide-y divide-border">
            {order.items.map((item, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between text-sm">
                <span>
                  {item.quantity} × <strong>{item.name}</strong>
                </span>
                <span className="font-medium">{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-border space-y-1.5 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Delivery Fee</span>
              <span>{formatCurrency(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Taxes</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>
            <div className="flex justify-between font-heading text-base font-bold text-charcoal pt-2">
              <span>Total ({order.paymentMethod} • {order.paymentStatus})</span>
              <span className="text-primary">{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="w-5 h-5 text-primary" />
              <h3 className="font-heading text-lg font-bold text-charcoal">
                Delivery Address
              </h3>
            </div>
            <p className="text-sm font-semibold text-charcoal">
              {order.deliveryAddress?.fullName}
            </p>
            <p className="text-sm text-muted mt-1">
              {order.deliveryAddress?.street}
              {order.deliveryAddress?.apartment ? `, ${order.deliveryAddress.apartment}` : ""},{" "}
              {order.deliveryAddress?.city}, {order.deliveryAddress?.state} -{" "}
              {order.deliveryAddress?.postalCode}
            </p>
            <p className="text-xs text-charcoal mt-2">Phone: {order.deliveryAddress?.phone}</p>
            {order.deliveryInstructions && (
              <p className="text-xs text-muted mt-2">
                Note: {order.deliveryInstructions}
              </p>
            )}
          </div>

          {order.deliveryPartner && (
            <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Bike className="w-5 h-5 text-success" />
                <h3 className="font-heading text-lg font-bold text-charcoal">
                  Delivery Partner
                </h3>
              </div>
              <p className="text-sm font-semibold text-charcoal">
                {order.deliveryPartner.name}
              </p>
              {order.deliveryPartner.phone && (
                <p className="text-xs text-muted mt-1 inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> {order.deliveryPartner.phone}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        title="Cancel Order?"
      >
        <p className="text-sm text-muted mb-6">
          Are you sure you want to cancel order <strong>{order.orderNumber}</strong>?
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setConfirmCancelOpen(false)}>
            Keep Order
          </Button>
          <Button variant="danger" loading={cancelling} onClick={handleCancelOrder}>
            Confirm Cancellation
          </Button>
        </div>
      </Modal>
    </div>
  );
}
