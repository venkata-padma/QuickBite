import FoodCard from "./FoodCard.jsx";
import Loader from "../common/Loader.jsx";
import EmptyState from "../common/EmptyState.jsx";

export default function FoodList({
  foods = [],
  loading = false,
  onAddToCart,
  addingId = null,
  showRestaurant = true,
  emptyTitle = "No dishes found",
  emptyDescription = "Try selecting another category or clearing your filters.",
}) {
  if (loading) {
    return <Loader count={6} />;
  }

  if (!foods.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {foods.map((food) => (
        <FoodCard
          key={food._id}
          food={food}
          onAddToCart={onAddToCart}
          adding={addingId === food._id}
          showRestaurant={showRestaurant}
        />
      ))}
    </div>
  );
}
