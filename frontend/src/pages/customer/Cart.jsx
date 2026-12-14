import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Sparkles, Trash2 } from "lucide-react";
import { EmptyCartVisual } from "../../components/animations/CartAnimation.jsx";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { EASE_PREMIUM } from "../../components/animations/MotionPrimitives.jsx";
import CartItem from "../../components/cart/CartItem.jsx";
import CartSummary from "../../components/cart/CartSummary.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function Cart() {
  const { cart, summary, loading, updateQuantity, removeItem, clearCart } = useCart();
  const { showToast } = useNotifications();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const handleUpdate = async (foodId, qty) => {
    setBusy(true);
    try {
      await updateQuantity(foodId, qty);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update cart", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (foodId) => {
    setBusy(true);
    try {
      await removeItem(foodId);
      showToast("Item removed from cart", "info");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to remove item", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    setBusy(true);
    try {
      await clearCart();
      showToast("Cart cleared", "info");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Loader label="Loading your cart..." />
      </div>
    );
  }

  if (!cart?.items?.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_PREMIUM }}
        className="max-w-5xl mx-auto px-4 sm:px-6 py-16"
      >
        <div className="bg-white border border-border rounded-3xl p-10 text-center max-w-md mx-auto shadow-sm">
          <EmptyCartVisual />
          <h3 className="font-heading text-xl font-bold text-charcoal mb-2">
            Your cart is waiting for a meal
          </h3>
          <p className="text-sm text-muted mb-6 leading-relaxed">
            Explore nearby kitchens and add fresh dishes to start your order.
          </p>
          <Link to="/restaurants">
            <Button size="lg">Browse Restaurants</Button>
          </Link>
        </div>
      </motion.div>
    );
  }

  const minOrder = Number(cart.restaurant?.minOrderAmount || 0);
  const minProgress = minOrder > 0 ? Math.min(100, (summary.subtotal / minOrder) * 100) : 100;
  const totalSavings = cart.items.reduce((acc, entry) => {
    const f = entry.food || {};
    if (f.discountPrice !== null && f.discountPrice !== undefined && f.discountPrice < f.price) {
      return acc + (f.price - f.discountPrice) * entry.quantity;
    }
    return acc;
  }, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_PREMIUM }}
      className="max-w-6xl mx-auto px-4 sm:px-6 py-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-3xl font-bold text-charcoal">Your Cart</h1>
          {cart.restaurant && (
            <p className="text-sm text-muted mt-1">
              Ordering from{" "}
              <Link
                to={`/restaurants/${cart.restaurant._id}`}
                className="font-semibold text-primary hover:underline"
              >
                {cart.restaurant.name}
              </Link>
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={handleClear} disabled={busy}>
          <Trash2 className="w-4 h-4" />
          Clear Cart
        </Button>
      </div>

      {/* Real minimum-order & savings feedback bar */}
      {(minOrder > 0 || totalSavings > 0) && (
        <div className="bg-white border border-border rounded-2xl p-4 mb-6 space-y-2.5 shadow-sm">
          {minOrder > 0 && (
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                {summary.subtotal >= minOrder ? (
                  <span className="inline-flex items-center gap-1.5 text-success">
                    <CheckCircle2 className="w-4 h-4" />
                    Minimum order ({formatCurrency(minOrder)}) met — ready for checkout!
                  </span>
                ) : (
                  <span className="text-charcoal">
                    Add <strong>{formatCurrency(minOrder - summary.subtotal)}</strong> more to
                    reach {cart.restaurant?.name}&apos;s minimum order of {formatCurrency(minOrder)}
                  </span>
                )}
                <span className="text-muted">{Math.round(minProgress)}%</span>
              </div>
              <div className="h-2 rounded-full bg-cream overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${minProgress}%` }}
                  transition={{ duration: 0.45, ease: EASE_PREMIUM }}
                  className={`h-full rounded-full ${
                    summary.subtotal >= minOrder ? "bg-success" : "bg-secondary"
                  }`}
                />
              </div>
            </div>
          )}

          {totalSavings > 0 && (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
              <Sparkles className="w-3.5 h-3.5" />
              Menu offer savings applied: {formatCurrency(totalSavings)} saved on this order
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <AnimatePresence mode="popLayout">
            {cart.items.map((item) => (
              <CartItem
                key={item.food._id}
                item={item}
                disabled={busy}
                onUpdateQuantity={handleUpdate}
                onRemove={handleRemove}
              />
            ))}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-4">
          <CartSummary
            summary={summary}
            action={
              <Button
                className="w-full"
                size="lg"
                disabled={minOrder > 0 && summary.subtotal < minOrder}
                onClick={() => navigate("/checkout")}
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </Button>
            }
          />
        </div>
      </div>
    </motion.div>
  );
}
