import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Plus,
  Wallet,
} from "lucide-react";
import { authService } from "../../services/authService.js";
import { orderService } from "../../services/orderService.js";
import { paymentService } from "../../services/paymentService.js";
import { addressSchema } from "../../utils/validation.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import { EASE_PREMIUM } from "../../components/animations/MotionPrimitives.jsx";
import { OrderSuccessCheckmark } from "../../components/animations/CheckoutTransition.jsx";
import CartSummary from "../../components/cart/CartSummary.jsx";
import OrderTimeline from "../../components/orders/OrderTimeline.jsx";
import Button from "../../components/common/Button.jsx";
import Input from "../../components/common/Input.jsx";
import Modal from "../../components/common/Modal.jsx";
import Loader from "../../components/common/Loader.jsx";

const CHECKOUT_STEPS = [
  { id: 1, label: "Delivery Address" },
  { id: 2, label: "Delivery Details" },
  { id: 3, label: "Payment" },
  { id: 4, label: "Confirmation" },
];

export default function Checkout() {
  const { cart, summary, fetchCart } = useCart();
  const { showToast } = useNotifications();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [instructions, setInstructions] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);

  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [simModalOrder, setSimModalOrder] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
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
      setStep(1);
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
        setConfirmedOrder(order);
        setStep(4);
        showToast(`Order ${order.orderNumber} placed with Cash on Delivery!`, "success");
        return;
      }

      if (paymentMethod === "SIMULATED") {
        await paymentService.createPaymentSession(order._id);
        setSimModalOrder(order);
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
      const result = await paymentService.verifySimulatedPayment({
        orderId: simModalOrder._id,
        outcome,
      });
      const updatedOrder = result?.order
        ? { ...simModalOrder, paymentStatus: result.order.paymentStatus }
        : simModalOrder;
      setSimModalOrder(null);
      setConfirmedOrder(updatedOrder);
      setStep(4);
      showToast(
        outcome === "SUCCESS"
          ? "Test payment confirmed by backend!"
          : "Test payment marked as failed.",
        outcome === "SUCCESS" ? "success" : "error"
      );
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

  if (!cart?.items?.length && !simModalOrder && !confirmedOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h2 className="font-heading text-2xl font-bold text-charcoal mb-3">
          Your cart is empty
        </h2>
        <Button onClick={() => navigate("/restaurants")}>Explore Restaurants</Button>
      </div>
    );
  }

  const selectedAddress = addresses.find((a) => a._id === selectedAddressId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold text-charcoal mb-4">Checkout</h1>

        {/* Multi-step Progress Header */}
        <div className="bg-white border border-border rounded-2xl p-4 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CHECKOUT_STEPS.map((item) => {
              const active = step === item.id;
              const completed = step > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={step === 4 || item.id > step}
                  onClick={() => item.id < step && step < 4 && setStep(item.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-colors ${
                    active
                      ? "bg-primary/10 text-primary"
                      : completed
                        ? "bg-success/10 text-success cursor-pointer"
                        : "text-muted"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      active
                        ? "bg-primary text-white"
                        : completed
                          ? "bg-success text-white"
                          : "bg-cream border border-border text-muted"
                    }`}
                  >
                    {completed ? "✓" : item.id}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {step === 4 && confirmedOrder ? (
        /* Step 4: Order Confirmation */
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          className="max-w-3xl mx-auto bg-white border border-border rounded-3xl p-6 sm:p-10 shadow-sm space-y-6"
        >
          <div className="text-center space-y-3">
            <OrderSuccessCheckmark />
            <p className="text-xs font-bold uppercase tracking-wider text-success">
              Order Confirmed
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-charcoal">
              Thank you! Your order is on the way.
            </h2>
            <p className="text-sm text-muted">
              Order <strong className="text-charcoal">{confirmedOrder.orderNumber}</strong> •
              Payment:{" "}
              <strong className="text-charcoal">
                {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})
              </strong>
            </p>
            {confirmedOrder.restaurant?.estimatedDeliveryTime && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cream border border-border text-xs font-semibold text-charcoal">
                <Clock className="w-3.5 h-3.5 text-secondary" />
                Estimated Arrival: {confirmedOrder.restaurant.estimatedDeliveryTime}
              </span>
            )}
          </div>

          <div className="pt-4 border-t border-border">
            <OrderTimeline
              status={confirmedOrder.status}
              statusHistory={confirmedOrder.statusHistory}
            />
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button size="lg" onClick={() => navigate(`/orders/${confirmedOrder._id}`)}>
              Track Live Order
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate("/restaurants")}>
              Continue Browsing
            </Button>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {step === 1 && (
                /* Step 1: Delivery Address */
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                  className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-primary" />
                      <h2 className="font-heading text-lg font-bold text-charcoal">
                        1. Choose Delivery Address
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
                          <motion.button
                            key={addr._id}
                            type="button"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.99 }}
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
                              {addr.apartment ? `, ${addr.apartment}` : ""}, {addr.city},{" "}
                              {addr.state} - {addr.postalCode}
                            </p>
                            <p className="text-xs text-charcoal mt-1">Phone: {addr.phone}</p>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <Button
                      disabled={!selectedAddressId}
                      onClick={() => setStep(2)}
                    >
                      Continue to Delivery Details
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                /* Step 2: Delivery Details */
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                  className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-5"
                >
                  <div className="flex items-center gap-2">
                    <Bike className="w-5 h-5 text-primary" />
                    <h2 className="font-heading text-lg font-bold text-charcoal">
                      2. Delivery Details & Instructions
                    </h2>
                  </div>

                  <div className="p-4 rounded-2xl bg-cream border border-border flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        Dispatch Route
                      </p>
                      <p className="text-sm font-semibold text-charcoal">
                        {cart.restaurant?.name} → {selectedAddress?.label} ({selectedAddress?.city})
                      </p>
                      <p className="text-xs text-muted">
                        Delivering to: {selectedAddress?.street}, {selectedAddress?.postalCode}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-border text-xs font-semibold text-charcoal">
                      <Clock className="w-4 h-4 text-secondary animate-qb-float" />
                      ETA: {cart.restaurant?.estimatedDeliveryTime || "30-40 mins"}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-charcoal mb-1.5">
                      Delivery Instructions (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="e.g., Leave at the security desk or ring the bell twice"
                      className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Button variant="outline" onClick={() => setStep(1)}>
                      <ArrowLeft className="w-4 h-4" />
                      Back
                    </Button>
                    <Button onClick={() => setStep(3)}>
                      Continue to Payment
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                /* Step 3: Payment */
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                  className="bg-white border border-border rounded-2xl p-6 shadow-sm space-y-5"
                >
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <h2 className="font-heading text-lg font-bold text-charcoal">
                      3. Select Payment Method
                    </h2>
                  </div>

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
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = paymentMethod === opt.id;
                      return (
                        <motion.label
                          key={opt.id}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.99 }}
                          className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
                            active
                              ? "border-primary bg-cream/60 ring-2 ring-primary/15"
                              : "border-border bg-white"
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
                        </motion.label>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Button variant="outline" onClick={() => setStep(2)} disabled={placingOrder}>
                      <ArrowLeft className="w-4 h-4" />
                      Back
                    </Button>
                    <Button size="lg" loading={placingOrder} onClick={handlePlaceOrder}>
                      Place Order • {formatCurrency(summary.totalAmount)}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="lg:col-span-4">
            <CartSummary summary={summary} />
          </div>
        </div>
      )}

      {/* Add Address Modal */}
      <Modal
        isOpen={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
        title="Add Delivery Address"
      >
        <form onSubmit={handleSubmit(handleSaveAddress)} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Label"
              placeholder="Home / Work"
              error={errors.label?.message}
              {...register("label")}
            />
            <Input
              label="Phone"
              placeholder="+91..."
              error={errors.phone?.message}
              {...register("phone")}
            />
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
            <Input
              label="Postal Code"
              error={errors.postalCode?.message}
              {...register("postalCode")}
            />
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
            Confirm backend payment verification for this order:
          </p>
          <div className="flex gap-3">
            <Button
              variant="success"
              className="flex-1"
              loading={processingPayment}
              onClick={() => handleSimulatedOutcome("SUCCESS")}
            >
              Confirm Payment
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
