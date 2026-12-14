import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Star } from "lucide-react";
import { FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { restaurantService } from "../../services/restaurantService.js";
import { authService } from "../../services/authService.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import RestaurantHeader from "../../components/restaurant/RestaurantHeader.jsx";
import FoodCategory from "../../components/food/FoodCategory.jsx";
import FoodList from "../../components/food/FoodList.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Loader from "../../components/common/Loader.jsx";
import Button from "../../components/common/Button.jsx";

export default function RestaurantDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addItem, triggerFlyToCart } = useCart();
  const { showToast } = useNotifications();

  const [restaurant, setRestaurant] = useState(null);
  const [categories, setCategories] = useState([]);
  const [foods, setFoods] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [foodSearch, setFoodSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");
  const [addingId, setAddingId] = useState(null);

  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    try {
      const data = await restaurantService.getRestaurantById(id);
      setRestaurant(data.restaurant);
      setCategories(data.categories || []);
      setFoods(data.foods || []);

      if (data.restaurant?._id) {
        const rev = await restaurantService.getReviews(data.restaurant._id);
        setReviews(rev || []);
      }
    } catch {
      showToast("Failed to load restaurant menu", "error");
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (isAuthenticated && user?.role === "customer") {
      authService
        .getWishlist()
        .then((list) => setWishlistIds(list.map((r) => r._id)))
        .catch(() => {});
    }
  }, [isAuthenticated, user?.role]);

  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      if (selectedCategory && f.category?._id !== selectedCategory) return false;
      if (vegOnly && !f.isVeg) return false;
      const effectivePrice = f.discountPrice ?? f.price;
      if (maxPrice && effectivePrice > Number(maxPrice)) return false;
      if (foodSearch.trim()) {
        const q = foodSearch.toLowerCase();
        if (
          !f.name.toLowerCase().includes(q) &&
          !(f.description || "").toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [foods, selectedCategory, vegOnly, maxPrice, foodSearch]);

  const handleAddToCart = async (food, sourceEl) => {
    if (!isAuthenticated) {
      navigate("/login");
      return { added: false };
    }
    if (user?.role !== "customer") {
      showToast("Please sign in with a customer account to order.", "error");
      return { added: false };
    }
    setAddingId(food._id);
    try {
      const res = await addItem(food._id, 1);
      if (res.added) {
        triggerFlyToCart(sourceEl, food.image || FALLBACK_FOOD_IMAGE);
        showToast(`${food.name} added to cart`, "success");
      }
      return res;
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to add item", "error");
      return { added: false };
    } finally {
      setAddingId(null);
    }
  };

  const handleToggleWishlist = async (restaurantId) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      const data = await authService.toggleWishlist(restaurantId);
      setWishlistIds(data.wishlist.map((r) => r._id));
      showToast(data.added ? "Added to wishlist" : "Removed from wishlist", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update wishlist", "error");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setSavingReview(true);
    try {
      await restaurantService.saveReview({
        restaurantId: restaurant._id,
        rating: ratingInput,
        comment: commentInput,
      });
      showToast("Thank you for your review!", "success");
      setCommentInput("");
      await loadDetails();
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to submit review", "error");
    } finally {
      setSavingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <Loader label="Loading restaurant menu..." />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h2 className="font-heading text-2xl font-bold text-charcoal mb-2">
          Restaurant not found
        </h2>
        <Button onClick={() => navigate("/restaurants")}>Back to Restaurants</Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <RestaurantHeader
        restaurant={restaurant}
        isWishlisted={wishlistIds.includes(restaurant._id)}
        onToggleWishlist={user?.role === "customer" ? handleToggleWishlist : null}
      />

      {/* Menu Filter Bar */}
      <div className="bg-white border border-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6">
            <SearchBar
              value={foodSearch}
              onChange={setFoodSearch}
              placeholder="Search dishes in this menu..."
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal"
            >
              <option value="">Any Price</option>
              <option value="199">Under ₹199</option>
              <option value="399">Under ₹399</option>
              <option value="699">Under ₹699</option>
            </select>
          </div>
          <label className="md:col-span-3 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-border bg-cream/60 text-sm font-medium text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              className="accent-success"
            />
            Pure Veg Only
          </label>
        </div>

        <FoodCategory
          categories={categories}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </div>

      {/* Menu Grid */}
      <section>
        <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">
          Menu ({filteredFoods.length})
        </h2>
        <FoodList
          foods={filteredFoods}
          onAddToCart={handleAddToCart}
          addingId={addingId}
          showRestaurant={false}
        />
      </section>

      {/* Reviews Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-border">
        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-heading text-xl font-bold text-charcoal">
            Customer Reviews ({reviews.length})
          </h3>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted bg-white border border-border rounded-2xl p-6">
              No reviews yet. Be the first to share your experience!
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="bg-white border border-border rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-sm text-charcoal">
                      {rev.customer?.name || "Verified Diner"}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-success/10 text-success text-xs font-bold">
                      <Star className="w-3 h-3 fill-success" />
                      {rev.rating}
                    </span>
                  </div>
                  {rev.comment && <p className="text-sm text-muted">{rev.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-border rounded-2xl p-6">
            <h3 className="font-heading text-lg font-bold text-charcoal mb-3">
              Rate this Restaurant
            </h3>
            {user?.role === "customer" ? (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-charcoal mb-1.5">
                    Rating
                  </label>
                  <select
                    value={ratingInput}
                    onChange={(e) => setRatingInput(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value={5}>5 — Excellent</option>
                    <option value={4}>4 — Very Good</option>
                    <option value={3}>3 — Good</option>
                    <option value={2}>2 — Fair</option>
                    <option value={1}>1 — Poor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-charcoal mb-1.5">
                    Review Comment
                  </label>
                  <textarea
                    rows={3}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="How was the food quality and packaging?"
                    className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>

                <Button type="submit" loading={savingReview} className="w-full">
                  Submit Review
                </Button>
              </form>
            ) : (
              <p className="text-sm text-muted">
                Sign in with a customer account to leave a restaurant review.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
