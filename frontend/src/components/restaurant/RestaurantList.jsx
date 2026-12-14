import { motion } from "framer-motion";
import RestaurantCard from "./RestaurantCard.jsx";
import Loader from "../common/Loader.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { fadeInUp, staggerContainer } from "../animations/MotionPrimitives.jsx";

export default function RestaurantList({
  restaurants = [],
  loading = false,
  wishlistIds = [],
  onToggleWishlist = null,
  emptyTitle = "No restaurants found",
  emptyDescription = "Try adjusting your search or filter criteria.",
}) {
  if (loading) {
    return <Loader count={6} />;
  }

  if (!restaurants.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {restaurants.map((restaurant) => (
        <motion.div key={restaurant._id} variants={fadeInUp}>
          <RestaurantCard
            restaurant={restaurant}
            isWishlisted={wishlistIds.includes(restaurant._id)}
            onToggleWishlist={onToggleWishlist}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}
