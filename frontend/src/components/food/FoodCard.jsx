import { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Star } from "lucide-react";
import { FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Button from "../common/Button.jsx";

export default function FoodCard({ food, onAddToCart, adding = false, showRestaurant = true }) {
  const { cart, updateQuantity } = useCart();
  const { showToast } = useNotifications();
  const [updatingQty, setUpdatingQty] = useState(false);

  const effectivePrice =
    food.discountPrice !== null && food.discountPrice !== undefined
      ? food.discountPrice
      : food.price;
  const hasDiscount = effectivePrice < food.price;

  const cartItem = (cart?.items || []).find(
    (item) => (item.food?._id || item.food) === food._id
  );
  const cartQuantity = cartItem?.quantity || 0;

  const handleQuantityChange = async (nextQty) => {
    setUpdatingQty(true);
    try {
      await updateQuantity(food._id, nextQty);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update quantity", "error");
    } finally {
      setUpdatingQty(false);
    }
  };

  return (
    <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      <div className="relative aspect-[16/10] bg-cream overflow-hidden">
        <img
          src={food.image || FALLBACK_FOOD_IMAGE}
          alt={food.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <span
          className={`absolute top-3 left-3 px-2 py-0.5 rounded-md text-[11px] font-bold border ${
            food.isVeg
              ? "bg-white/95 text-success border-success/30"
              : "bg-white/95 text-primary border-primary/30"
          }`}
        >
          {food.isVeg ? "VEG" : "NON-VEG"}
        </span>
        {!food.isAvailable && (
          <div className="absolute inset-0 bg-charcoal/60 flex items-center justify-center">
            <span className="px-3 py-1 rounded-lg bg-white text-charcoal text-xs font-bold">
              Unavailable
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-heading text-base font-bold text-charcoal line-clamp-1">
              {food.name}
            </h4>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-charcoal shrink-0">
              <Star className="w-3.5 h-3.5 text-secondary fill-secondary" />
              {Number(food.rating || 4.5).toFixed(1)}
            </span>
          </div>

          {showRestaurant && food.restaurant?.name && (
            <Link
              to={`/restaurants/${food.restaurant._id}`}
              className="text-xs font-medium text-primary hover:underline block mt-0.5"
            >
              {food.restaurant.name}
            </Link>
          )}

          {food.description && (
            <p className="text-xs text-muted mt-1.5 line-clamp-2 leading-relaxed">
              {food.description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-base font-bold text-charcoal">
              {formatCurrency(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-muted line-through">
                {formatCurrency(food.price)}
              </span>
            )}
          </div>

          {cartQuantity > 0 ? (
            <div className="inline-flex items-center rounded-xl border border-primary/30 bg-primary/10">
              <button
                type="button"
                disabled={updatingQty || !food.isAvailable}
                onClick={() => handleQuantityChange(cartQuantity - 1)}
                className="p-2 text-primary hover:bg-primary/15 rounded-l-xl disabled:opacity-50 transition-colors"
                aria-label={`Decrease quantity of ${food.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 text-sm font-bold text-primary min-w-[26px] text-center">
                {cartQuantity}
              </span>
              <button
                type="button"
                disabled={updatingQty || !food.isAvailable || cartQuantity >= 50}
                onClick={() => handleQuantityChange(cartQuantity + 1)}
                className="p-2 text-primary hover:bg-primary/15 rounded-r-xl disabled:opacity-50 transition-colors"
                aria-label={`Increase quantity of ${food.name}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Button
              size="sm"
              disabled={!food.isAvailable || adding}
              loading={adding}
              onClick={() => onAddToCart(food)}
            >
              <Plus className="w-4 h-4" />
              Add
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
