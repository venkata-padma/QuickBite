import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Clock, Minus, Plus, Star } from "lucide-react";
import { FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { getDishVideoUrl } from "../../utils/dishVideo.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import { EASE_PREMIUM } from "../animations/MotionPrimitives.jsx";
import { AnimatedQuantityValue } from "../animations/CartAnimation.jsx";
import Button from "../common/Button.jsx";

export default function FoodCard({ food, onAddToCart, adding = false, showRestaurant = true }) {
  const { cart, updateQuantity } = useCart();
  const { showToast } = useNotifications();
  const prefersReducedMotion = useReducedMotion();

  const [updatingQty, setUpdatingQty] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const imgRef = useRef(null);
  const dishVideoUrl = getDishVideoUrl(food);

  const effectivePrice =
    food.discountPrice !== null && food.discountPrice !== undefined
      ? food.discountPrice
      : food.price;
  const hasDiscount = effectivePrice < food.price;

  const cartItem = (cart?.items || []).find(
    (item) => (item.food?._id || item.food) === food._id
  );
  const cartQuantity = cartItem?.quantity || 0;

  const handleAddClick = async () => {
    const result = await onAddToCart(food, imgRef.current);
    if (result?.added) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1400);
    }
  };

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
    <motion.div
      whileHover={prefersReducedMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.24, ease: EASE_PREMIUM }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setVideoReady(false);
      }}
      className="group bg-white border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-300 flex flex-col h-full"
    >
      {/* Clean, unobstructed food photograph with hover prep-video cross-fade */}
      <Link
        to={`/foods/${food._id}`}
        className="relative block aspect-[16/10] bg-cream overflow-hidden"
      >
        <img
          ref={imgRef}
          src={food.image || FALLBACK_FOOD_IMAGE}
          alt={food.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {isHovered && food.isAvailable && !prefersReducedMotion && (
          <video
            src={dishVideoUrl}
            poster={food.image || FALLBACK_FOOD_IMAGE}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoReady(false)}
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-all duration-500 ease-out ${
              videoReady ? "opacity-100 scale-105" : "opacity-0 scale-100"
            }`}
          />
        )}

        {!food.isAvailable && (
          <div className="absolute inset-0 bg-charcoal/60 flex items-center justify-center">
            <span className="px-3 py-1 rounded-lg bg-white text-charcoal text-xs font-bold">
              Unavailable
            </span>
          </div>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link to={`/foods/${food._id}`} className="min-w-0 flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  food.isVeg ? "bg-success" : "bg-primary"
                }`}
                title={food.isVeg ? "Vegetarian" : "Non-Vegetarian"}
              />
              <h4 className="font-heading text-base font-bold text-charcoal line-clamp-1 group-hover:text-primary transition-colors">
                {food.name}
              </h4>
            </Link>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-charcoal shrink-0">
              <Star className="w-3.5 h-3.5 text-secondary fill-secondary" />
              {Number(food.rating || 4.5).toFixed(1)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-1">
            {showRestaurant && food.restaurant?.name ? (
              <Link
                to={`/restaurants/${food.restaurant._id}`}
                className="text-xs font-medium text-primary hover:underline truncate"
              >
                {food.restaurant.name}
              </Link>
            ) : (
              <span className="text-[11px] font-medium text-muted">
                {food.isVeg ? "Pure Veg" : "Non-Veg"}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] text-muted shrink-0">
              <Clock className="w-3 h-3 text-secondary" />
              {food.preparationTime || 20}m
            </span>
          </div>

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

          <div className="flex items-center gap-2">
            <AnimatePresence>
              {justAdded && (
                <motion.span
                  initial={{ opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 6 }}
                  transition={{ duration: 0.2 }}
                  className="text-[11px] font-semibold text-success inline-flex items-center gap-0.5"
                >
                  <Check className="w-3 h-3" /> Added
                </motion.span>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              {cartQuantity > 0 ? (
                <motion.div
                  key="stepper"
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE_PREMIUM }}
                  className="inline-flex items-center rounded-xl border border-primary/30 bg-primary/10"
                >
                  <motion.button
                    whileTap={{ scale: 0.86 }}
                    type="button"
                    disabled={updatingQty || !food.isAvailable}
                    onClick={() => handleQuantityChange(cartQuantity - 1)}
                    className="p-2 text-primary hover:bg-primary/15 rounded-l-xl disabled:opacity-50 transition-colors"
                    aria-label={`Decrease quantity of ${food.name}`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </motion.button>
                  <AnimatedQuantityValue
                    value={cartQuantity}
                    className="text-sm font-bold text-primary"
                  />
                  <motion.button
                    whileTap={{ scale: 0.86 }}
                    type="button"
                    disabled={updatingQty || !food.isAvailable || cartQuantity >= 50}
                    onClick={() => handleQuantityChange(cartQuantity + 1)}
                    className="p-2 text-primary hover:bg-primary/15 rounded-r-xl disabled:opacity-50 transition-colors"
                    aria-label={`Increase quantity of ${food.name}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div
                  key="add-btn"
                  initial={{ scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.88, opacity: 0 }}
                  transition={{ duration: 0.18, ease: EASE_PREMIUM }}
                >
                  <Button
                    size="sm"
                    disabled={!food.isAvailable || adding}
                    loading={adding}
                    onClick={handleAddClick}
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
