import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, CreditCard, MapPin, Plus, Wallet } from "lucide-react";
import { authService } from "../../services/authService.js";
import { orderService } from "../../services/orderService.js";
import { paymentService } from "../../services/paymentService.js";
import { addressSchema } from "../../utils/validation.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import CartSummary from "../../components/cart/CartSummary.jsx";
import Button from "../../components/common/Button.jsx";
import Input from "../../components/common/Input.jsx";
import Modal from "../../components/common/Modal.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function Checkout() {
  const { cart, summary, fetchCart } = useCart();
  const { showToast } = useNotifications();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [instructions, setInstructions] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);

  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [simModalOrder, setSimModalOrder] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [idempotencyKey] = useState(
    () => `qb-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: "Home", isDefault: true },
  });

  useEffect(() => {
    authService
      .getAddresses()
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
      })
      .catch(() => showToast("Failed to fetch delivery addresses", "error"))
      .finally(() => setLoadingAddresses(false));
  }, [showToast]);

  const handleSaveAddress = async (values) => {
    try {
      const created = await authService.createAddress(values);
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created._id);
      setAddressModalOpen(false);
      reset();
      showToast("Delivery address saved", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save address", "error");
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast("Please select or add a delivery address", "error");
      return;
    }

    setPlacingOrder(true);
    try {
      const { order } = await orderService.placeOrder({
        addressId: selectedAddressId,
        deliveryInstructions: instructions,
        paymentMethod,
        idempotencyKey,
      });

      await fetchCart();

      if (paymentMethod === "COD") {
        showToast(`Order ${order.orderNumber} placed with Cash on Delivery!`, "success");
        navigate(`/orders/${order._id}`);
        return;
      }

      if (paymentMethod === "SIMULATED") {
        await paymentService.createPaymentSession(order._id);
        setSimModalOrder(order);
        return;
      }

      if (paymentMethod === "RAZORPAY") {
        const selectedAddr = addresses.find((a) => a._id === selectedAddressId);
        const result = await paymentService.openRazorpayCheckout({
          order,
          prefill: {
            name: selectedAddr?.fullName || "",
            contact: selectedAddr?.phone || "",
          },
        });
        if (result.status === "PAID") {
          showToast("Razorpay payment verified successfully!", "success");
        } else {
          showToast("Payment window closed. You can complete payment on the order page.", "info");
        }
        navigate(`/orders/${order._id}`);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Checkout failed", "error");
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleSimulatedOutcome = async (outcome) => {
    if (!simModalOrder) return;
    setProcessingPayment(true);
    try {
      await paymentService.verifySimulatedPayment({
        orderId: simModalOrder._id,
        outcome,
      });
      showToast(
        outcome === "SUCCESS"
          ? "Test payment verified successfully!"
          : "Test payment marked as failed.",
        outcome === "SUCCESS" ? "success" : "error"
      );
      const targetOrderId = simModalOrder._id;
      setSimModalOrder(null);
      navigate(`/orders/${targetOrderId}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Payment verification error", "error");
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loadingAddresses) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Loader label="Preparing checkout..." />
      </div>
    );
  }

  if (!cart?.items?.length && !simModalOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h2 className="font-heading text-2xl font-bold text-charcoal mb-3">
          Your cart is empty
        </h2>
        <Button onClick={() => navigate("/restaurants")}>Explore Restaurants</Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-heading text-3xl font-bold text-charcoal mb-6">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {/* Delivery Address */}
          <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                <h2 className="font-heading text-lg font-bold text-charcoal">
                  Delivery Address
                </h2>
              </div>
              <Button variant="outline" size="sm" onClick={() => setAddressModalOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Address
              </Button>
            </div>

            {addresses.length === 0 ? (
              <p className="text-sm text-muted">
                No saved addresses yet. Add a delivery address to continue.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => {
                  const active = selectedAddressId === addr._id;
                  return (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr._id)}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        active
                          ? "border-primary bg-cream/60 ring-2 ring-primary/15"
                          : "border-border bg-white hover:bg-cream/30"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-primary">
                          {addr.label}
                        </span>
                        {active && <CheckCircle2 className="w-4 h-4 text-primary" />}
                      </div>
                      <p className="text-sm font-semibold text-charcoal">{addr.fullName}</p>
                      <p className="text-xs text-muted mt-1">
                        {addr.street}
                        {addr.apartment ? `, ${addr.apartment}` : ""}, {addr.city}, {addr.state} -{" "}
                        {addr.postalCode}
                      </p>
                      <p className="text-xs text-charcoal mt-1">Phone: {addr.phone}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delivery Instructions */}
          <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-charcoal mb-3">
              Delivery Instructions
            </h2>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Leave at the security desk or ring the bell twice"
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          {/* Payment Selection */}
          <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-charcoal mb-4">
              Payment Method
            </h2>
            <div className="space-y-3">
              {[
                {
                  id: "COD",
                  title: "Cash on Delivery",
                  desc: "Pay cash or UPI upon delivery",
                  icon: Wallet,
                },
                {
                  id: "SIMULATED",
                  title: "Simulated Test Payment",
                  desc: "Instant backend-verified test payment gateway",
                  icon: CreditCard,
                },
                {
                  id: "RAZORPAY",
                  title: "Razorpay (Test Mode)",
                  desc: "Requires Razorpay test keys in backend/.env",
                  icon: CreditCard,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
                      active ? "border-primary bg-cream/60" : "border-border bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.id}
                      checked={active}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="accent-primary"
                    />
                    <Icon className="w-5 h-5 text-primary shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-charcoal">{opt.title}</p>
                      <p className="text-xs text-muted">{opt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <CartSummary
            summary={summary}
            action={
              <Button
                className="w-full"
                size="lg"
                loading={placingOrder}
                onClick={handlePlaceOrder}
              >
                Place Order • {formatCurrency(summary.totalAmount)}
              </Button>
            }
          />
        </div>
      </div>

      {/* Add Address Modal */}
      <Modal
        isOpen={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
        title="Add Delivery Address"
      >
        <form onSubmit={handleSubmit(handleSaveAddress)} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Label" placeholder="Home / Work" error={errors.label?.message} {...register("label")} />
            <Input label="Phone" placeholder="+91..." error={errors.phone?.message} {...register("phone")} />
          </div>
          <Input label="Full Name" error={errors.fullName?.message} {...register("fullName")} />
          <Input label="Street Address" error={errors.street?.message} {...register("street")} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Apartment / Floor" {...register("apartment")} />
            <Input label="Landmark" {...register("landmark")} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="City" error={errors.city?.message} {...register("city")} />
            <Input label="State" error={errors.state?.message} {...register("state")} />
            <Input label="Postal Code" error={errors.postalCode?.message} {...register("postalCode")} />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setAddressModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Save Address
            </Button>
          </div>
        </form>
      </Modal>

      {/* Simulated Test Payment Gateway Modal */}
      <Modal
        isOpen={Boolean(simModalOrder)}
        onClose={() => {
          if (simModalOrder) navigate(`/orders/${simModalOrder._id}`);
        }}
        title="QuickBite Test Payment Gateway"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-cream border border-border">
            <p className="text-xs text-muted">Order Number</p>
            <p className="font-heading text-base font-bold text-charcoal">
              {simModalOrder?.orderNumber}
            </p>
            <p className="text-sm font-semibold text-primary mt-2">
              Amount: {formatCurrency(simModalOrder?.totalAmount)}
            </p>
          </div>
          <p className="text-sm text-muted">
            Simulate the backend payment verification result for this order:
          </p>
          <div className="flex gap-3">
            <Button
              variant="success"
              className="flex-1"
              loading={processingPayment}
              onClick={() => handleSimulatedOutcome("SUCCESS")}
            >
              Simulate Success
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              loading={processingPayment}
              onClick={() => handleSimulatedOutcome("FAILED")}
            >
              Simulate Failure
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
