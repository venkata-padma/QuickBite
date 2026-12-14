import { motion } from "framer-motion";
import { Clock, Heart, MapPin, Star } from "lucide-react";
import { FALLBACK_RESTAURANT_BANNER } from "../../utils/constants.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { EASE_PREMIUM } from "../animations/MotionPrimitives.jsx";

export default function RestaurantHeader({
  restaurant,
  isWishlisted = false,
  onToggleWishlist = null,
}) {
  if (!restaurant) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE_PREMIUM }}
      className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="relative h-56 sm:h-72 bg-cream overflow-hidden">
        <img
          src={restaurant.banner || FALLBACK_RESTAURANT_BANNER}
          alt={restaurant.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-charcoal/25 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            {restaurant.logo && (
              <motion.img
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                src={restaurant.logo}
                alt={`${restaurant.name} logo`}
                className="w-16 h-16 rounded-xl object-cover border-2 border-white bg-white shadow-md"
              />
            )}
            <div className="text-white">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-heading text-2xl sm:text-3xl font-bold">
                  {restaurant.name}
                </h1>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    restaurant.isOpen
                      ? "bg-success text-white"
                      : "bg-charcoal/80 text-white"
                  }`}
                >
                  {restaurant.isOpen ? "Open Now" : "Closed"}
                </span>
              </div>
              <p className="text-sm text-white/85 mt-1">
                {restaurant.cuisineTypes?.join(" • ")}
              </p>
            </div>
          </div>

          {onToggleWishlist && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => onToggleWishlist(restaurant._id)}
              className="px-3.5 py-2 rounded-xl bg-white text-charcoal text-xs font-semibold inline-flex items-center gap-1.5 shadow hover:bg-cream transition-colors"
            >
              <Heart
                className={`w-4 h-4 ${isWishlisted ? "fill-primary text-primary" : "text-muted"}`}
              />
              {isWishlisted ? "Saved" : "Save"}
            </motion.button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-t border-border">
        <p className="text-sm text-muted max-w-2xl">
          {restaurant.description || "Prepared fresh to order with quality ingredients."}
        </p>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          <div className="flex items-center gap-1.5 font-semibold text-charcoal">
            <Star className="w-4 h-4 text-success fill-success" />
            <span>{Number(restaurant.rating || 0).toFixed(1)}</span>
            <span className="text-muted font-normal">({restaurant.numReviews || 0})</span>
          </div>
          <div className="flex items-center gap-1.5 text-charcoal">
            <Clock className="w-4 h-4 text-secondary" />
            <span>{restaurant.estimatedDeliveryTime || "30-40 mins"}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted">
            <MapPin className="w-4 h-4 text-primary" />
            <span>
              {restaurant.address?.street}, {restaurant.address?.city}
            </span>
          </div>
          <div className="text-xs font-semibold px-3 py-1 rounded-full bg-cream border border-border text-charcoal">
            Delivery {formatCurrency(restaurant.deliveryFee)} • Min{" "}
            {formatCurrency(restaurant.minOrderAmount)}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
