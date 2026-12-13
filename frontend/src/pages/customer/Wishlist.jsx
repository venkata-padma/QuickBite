import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { authService } from "../../services/authService.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import RestaurantList from "../../components/restaurant/RestaurantList.jsx";
import Button from "../../components/common/Button.jsx";

export default function Wishlist() {
  const { showToast } = useNotifications();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService
      .getWishlist()
      .then(setWishlist)
      .catch(() => showToast("Failed to load wishlist", "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleToggle = async (restaurantId) => {
    try {
      const data = await authService.toggleWishlist(restaurantId);
      setWishlist(data.wishlist);
      showToast("Removed from wishlist", "info");
    } catch {
      showToast("Failed to update wishlist", "error");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-3xl font-bold text-charcoal">Saved Restaurants</h1>
          <p className="text-sm text-muted mt-1">Your favorite kitchens in one place</p>
        </div>
        <Link to="/restaurants">
          <Button variant="outline" size="sm">
            <Heart className="w-4 h-4 text-primary" /> Discover More
          </Button>
        </Link>
      </div>

      <RestaurantList
        restaurants={wishlist}
        loading={loading}
        wishlistIds={wishlist.map((r) => r._id)}
        onToggleWishlist={handleToggle}
        emptyTitle="Your wishlist is empty"
        emptyDescription="Tap the heart icon on any restaurant card to save it here."
      />
    </div>
  );
}
