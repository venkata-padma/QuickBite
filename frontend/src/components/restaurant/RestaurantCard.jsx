import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Clock, Heart, Star } from "lucide-react";
import { FALLBACK_RESTAURANT_BANNER } from "../../utils/constants.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { EASE_PREMIUM } from "../animations/MotionPrimitives.jsx";

export default function RestaurantCard({
  restaurant,
  isWishlisted = false,
  onToggleWishlist = null,
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.24, ease: EASE_PREMIUM }}
      className="group bg-white border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-300 flex flex-col h-full"
    >
      <Link
        to={`/restaurants/${restaurant._id}`}
        className="relative block aspect-[16/10] overflow-hidden bg-cream"
      >
        <img
          src={restaurant.banner || restaurant.logo || FALLBACK_RESTAURANT_BANNER}
          alt={restaurant.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {!restaurant.isOpen && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-charcoal/85 text-white text-xs font-semibold">
            Closed
          </span>
        )}

        {onToggleWishlist && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.8 }}
            animate={isWishlisted ? { scale: [1, 1.25, 1] } : { scale: 1 }}
            transition={{ duration: 0.3, ease: EASE_PREMIUM }}
            onClick={(e) => {
              e.preventDefault();
              onToggleWishlist(restaurant._id);
            }}
            aria-label="Toggle wishlist"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 border border-border flex items-center justify-center text-primary shadow-sm z-20"
          >
            <Heart
              className={`w-4 h-4 ${isWishlisted ? "fill-primary text-primary" : "text-muted"}`}
            />
          </motion.button>
        )}
      </Link>

      <Link
        to={`/restaurants/${restaurant._id}`}
        className="p-4 flex-1 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-heading text-base font-bold text-charcoal line-clamp-1 group-hover:text-primary transition-colors">
              {restaurant.name}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-success/10 text-success text-xs font-bold shrink-0">
              <Star className="w-3.5 h-3.5 fill-success" />
              {Number(restaurant.rating || 0).toFixed(1)}
            </span>
          </div>

          <p className="text-xs text-muted line-clamp-1 mb-3">
            {restaurant.cuisineTypes?.length > 0
              ? restaurant.cuisineTypes.join(" • ")
              : restaurant.description || "Freshly prepared meals"}
          </p>
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted">
          <span className="inline-flex items-center gap-1 font-medium text-charcoal">
            <Clock className="w-3.5 h-3.5 text-secondary" />
            {restaurant.estimatedDeliveryTime || "30-40 mins"}
          </span>
          <span>
            Delivery{" "}
            {restaurant.deliveryFee === 0 ? "Free" : formatCurrency(restaurant.deliveryFee)}
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
