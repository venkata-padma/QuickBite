import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import CartItem from "../../components/cart/CartItem.jsx";
import CartSummary from "../../components/cart/CartSummary.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Explore restaurants and add delicious dishes to get started."
          action={
            <Link to="/restaurants">
              <Button>Browse Restaurants</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <CartItem
              key={item.food._id}
              item={item}
              disabled={busy}
              onUpdateQuantity={handleUpdate}
              onRemove={handleRemove}
            />
          ))}
        </div>

        <div className="lg:col-span-4">
          <CartSummary
            summary={summary}
            action={
              <Button className="w-full" size="lg" onClick={() => navigate("/checkout")}>
                Proceed to Checkout
              </Button>
            }
          />
        </div>
      </div>
    </div>
  );
}
