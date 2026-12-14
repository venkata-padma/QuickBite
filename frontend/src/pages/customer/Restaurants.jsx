import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";
import { EASE_PREMIUM } from "../../components/animations/MotionPrimitives.jsx";
import { restaurantService } from "../../services/restaurantService.js";
import { authService } from "../../services/authService.js";
import { CUISINE_FILTERS } from "../../utils/constants.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import RestaurantList from "../../components/restaurant/RestaurantList.jsx";

export default function Restaurants() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useNotifications();
  const navigate = useNavigate();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [cuisine, setCuisine] = useState(searchParams.get("cuisine") || "All");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [minRating, setMinRating] = useState(searchParams.get("minRating") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "rating");
  const [openOnly, setOpenOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [restaurants, setRestaurants] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCity(searchParams.get("city") || "");
    if (searchParams.get("search") !== null) {
      setSearch(searchParams.get("search") || "");
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchRestaurants = async () => {
      setLoading(true);
      try {
        const data = await restaurantService.getRestaurants({
          search: search.trim() || undefined,
          cuisine: cuisine !== "All" ? cuisine : undefined,
          city: city || undefined,
          minRating: minRating || undefined,
          isOpen: openOnly ? "true" : undefined,
          sort,
          page,
          limit: 9,
        });
        setRestaurants(data.restaurants || []);
        setPagination(data.pagination || { page: 1, totalPages: 1 });
      } catch {
        showToast("Failed to load restaurants", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [search, cuisine, city, minRating, sort, openOnly, page, showToast]);

  useEffect(() => {
    if (isAuthenticated && user?.role === "customer") {
      authService
        .getWishlist()
        .then((list) => setWishlistIds(list.map((r) => r._id)))
        .catch(() => {});
    }
  }, [isAuthenticated, user?.role]);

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="font-heading text-3xl font-bold text-charcoal">
          All Restaurants {city ? `in ${city}` : ""}
        </h1>
        <p className="text-sm text-muted mt-1">
          Search by restaurant name, cuisine, ratings, and delivery preferences
        </p>
      </div>

      {/* Filters bar */}
      <div className="bg-white border border-border rounded-2xl p-4 sm:p-5 mb-8 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              onSubmit={(val) => {
                setSearchParams(val ? { search: val } : {});
                setPage(1);
              }}
              placeholder="Search restaurant or cuisine..."
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="">Any Rating</option>
              <option value="4">4.0+ Stars</option>
              <option value="4.5">4.5+ Stars</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="rating">Top Rated</option>
              <option value="popular">Most Popular</option>
              <option value="deliveryFee">Lowest Delivery Fee</option>
              <option value="newest">Newest</option>
            </select>
          </div>

          <label className="md:col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-border bg-cream/60 text-sm font-medium text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => {
                setOpenOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-primary"
            />
            Open Now
          </label>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pt-1">
          <SlidersHorizontal className="w-4 h-4 text-muted shrink-0 mr-1" />
          {CUISINE_FILTERS.map((c) => {
            const active = cuisine === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCuisine(c);
                  setPage(1);
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? "text-white border-primary"
                    : "bg-cream/60 text-charcoal border-border hover:bg-cream"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="restaurants-cuisine-pill"
                    transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                )}
                <span className="relative z-10">{c}</span>
              </button>
            );
          })}
        </div>
      </div>

      <RestaurantList
        restaurants={restaurants}
        loading={loading}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
