import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Flame, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { restaurantService } from "../../services/restaurantService.js";
import { foodService } from "../../services/foodService.js";
import { authService } from "../../services/authService.js";
import { CUISINE_FILTERS, FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import {
  EASE_PREMIUM,
  ScrollReveal,
  fadeInUp,
  staggerContainer,
} from "../../components/animations/MotionPrimitives.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Button from "../../components/common/Button.jsx";
import RestaurantList from "../../components/restaurant/RestaurantList.jsx";
import FoodList from "../../components/food/FoodList.jsx";

const HERO_REEL_CLIPS = [
  {
    src: "/videos/curry-wok.mp4",
    poster: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80",
    alt: "Chef tossing sizzling curry in wok",
  },
  {
    src: "/videos/pizza-serve.mp4",
    poster: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1200&q=80",
    alt: "Slicing fresh wood-fired cheese pizza",
  },
  {
    src: "/videos/burger.mp4",
    poster: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=80",
    alt: "Handcrafted gourmet cheeseburger",
  },
  {
    src: "/videos/grill-butter.mp4",
    poster: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80",
    alt: "Butter melting on hot seared grill platter",
  },
  {
    src: "/videos/dessert.mp4",
    poster: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=1200&q=80",
    alt: "Chocolate glaze pouring over dessert",
  },
  {
    src: "/videos/coffee.mp4",
    poster: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=80",
    alt: "Barista pouring creamy latte art",
  },
];

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const { addItem, triggerFlyToCart } = useCart();
  const { showToast } = useNotifications();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [heroClipIndex, setHeroClipIndex] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("All");
  const [popularRestaurants, setPopularRestaurants] = useState([]);
  const [topRatedRestaurants, setTopRatedRestaurants] = useState([]);
  const [popularFoods, setPopularFoods] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const interval = setInterval(() => {
      setHeroClipIndex((prev) => (prev + 1) % HERO_REEL_CLIPS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [prefersReducedMotion]);

  useEffect(() => {
    const loadHomeData = async () => {
      setLoading(true);
      try {
        const cuisineParam = selectedCuisine !== "All" ? selectedCuisine : undefined;
        const [popRes, topRes, foodsRes] = await Promise.all([
          restaurantService.getRestaurants({
            sort: "popular",
            limit: 6,
            cuisine: cuisineParam,
          }),
          restaurantService.getRestaurants({
            sort: "rating",
            limit: 3,
            cuisine: cuisineParam,
          }),
          foodService.getFoods({ sort: "popular", limit: 6 }),
        ]);

        setPopularRestaurants(popRes.restaurants || []);
        setTopRatedRestaurants(topRes.restaurants || []);
        setPopularFoods(foodsRes.foods || []);
      } catch {
        showToast("Unable to load storefront items right now.", "error");
      } finally {
        setLoading(false);
      }
    };

    loadHomeData();
  }, [selectedCuisine, showToast]);

  useEffect(() => {
    if (isAuthenticated && user?.role === "customer") {
      authService
        .getWishlist()
        .then((list) => setWishlistIds(list.map((r) => r._id)))
        .catch(() => {});
    } else {
      setWishlistIds([]);
    }
  }, [isAuthenticated, user?.role]);

  const handleSearch = (query) => {
    const trimmed = query.trim();
    navigate(trimmed ? `/restaurants?search=${encodeURIComponent(trimmed)}` : "/restaurants");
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
      showToast(err.response?.data?.message || "Could not update wishlist", "error");
    }
  };

  const handleAddToCart = async (food, sourceEl) => {
    if (!isAuthenticated) {
      navigate("/login");
      return { added: false };
    }
    if (user?.role !== "customer") {
      showToast("Only customer accounts can add items to a cart.", "error");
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

  return (
    <div>
      {/* Classic QuickBite Hero Section */}
      <section className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="lg:col-span-6 space-y-6"
          >
            <motion.span
              variants={fadeInUp}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cream border border-border text-xs font-semibold text-primary"
            >
              <Flame className="w-3.5 h-3.5" />
              Freshly prepared • Delivered in minutes
            </motion.span>

            <motion.h1
              variants={fadeInUp}
              className="font-heading text-3xl sm:text-5xl font-extrabold text-charcoal leading-tight"
            >
              Neighborhood kitchens, served warm at your table.
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="text-base text-muted leading-relaxed max-w-xl"
            >
              Discover top-rated local restaurants, explore curated menus, and track your order live
              from kitchen prep to your doorstep.
            </motion.p>

            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-3 max-w-xl">
              <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                onSubmit={handleSearch}
                placeholder="Search restaurants, biryani, pizza, desserts..."
              />
              <Button onClick={() => handleSearch(searchTerm)} className="shrink-0">
                Find Food
              </Button>
            </motion.div>

            <motion.div
              variants={fadeInUp}
              className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-muted"
            >
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-primary" /> Live order tracking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-success" /> Verified kitchens
              </span>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_PREMIUM }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl overflow-hidden border border-border shadow-md aspect-[16/11] bg-cream">
              <img
                src={HERO_REEL_CLIPS[0].poster}
                alt="Fresh gourmet meal spread"
                className="w-full h-full object-cover"
              />
              {!prefersReducedMotion && (
                <AnimatePresence mode="sync">
                  <motion.video
                    key={HERO_REEL_CLIPS[heroClipIndex].src}
                    src={HERO_REEL_CLIPS[heroClipIndex].src}
                    poster={HERO_REEL_CLIPS[heroClipIndex].poster}
                    aria-label={HERO_REEL_CLIPS[heroClipIndex].alt}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.85, ease: EASE_PREMIUM }}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Cuisine Category Navigation */}
      <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-xl font-bold text-charcoal">Browse by Cuisine</h2>
          <Link to="/restaurants" className="text-sm font-semibold text-primary hover:underline">
            View all
          </Link>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
          {CUISINE_FILTERS.map((cuisine) => {
            const active = selectedCuisine === cuisine;
            return (
              <button
                key={cuisine}
                type="button"
                onClick={() => setSelectedCuisine(cuisine)}
                className={`relative px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? "text-white border-primary"
                    : "bg-white text-charcoal border-border hover:bg-cream"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="home-cuisine-pill"
                    transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                )}
                <span className="relative z-10">{cuisine}</span>
              </button>
            );
          })}
        </div>
      </ScrollReveal>

      {/* Popular Restaurants */}
      <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal">Popular Restaurants</h2>
            <p className="text-sm text-muted mt-0.5">Most ordered kitchens in your area</p>
          </div>
          <Link
            to="/restaurants"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Explore all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <RestaurantList
          key={`pop-${selectedCuisine}-${loading}`}
          restaurants={popularRestaurants}
          loading={loading}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          emptyTitle="No restaurants published yet"
          emptyDescription="Approved restaurants will appear here once added to QuickBite."
        />
      </ScrollReveal>

      {/* Special Offers Banner */}
      <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="bg-charcoal text-cream rounded-3xl p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
              <Sparkles className="w-4 h-4" /> Weekend Kitchen Specials
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white">
              Zero delivery hassle on chef-curated combos
            </h2>
            <p className="text-sm text-cream/80">
              Explore discounted menu highlights and track every milestone in real time.
            </p>
          </div>
          <Link to="/restaurants">
            <Button variant="secondary" size="lg">
              Order Now
            </Button>
          </Link>
        </div>
      </ScrollReveal>

      {/* Popular Food Items */}
      <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal">Popular Dishes</h2>
            <p className="text-sm text-muted mt-0.5">
              Hover or tap &ldquo;Watch Prep&rdquo; on any dish to preview how it&apos;s prepared
            </p>
          </div>
        </div>

        <FoodList
          foods={popularFoods}
          loading={loading}
          onAddToCart={handleAddToCart}
          addingId={addingId}
        />
      </ScrollReveal>

      {/* Top-Rated Restaurants */}
      <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="mb-5">
          <h2 className="font-heading text-2xl font-bold text-charcoal">Top-Rated Kitchens</h2>
          <p className="text-sm text-muted mt-0.5">Highest rated by verified diners</p>
        </div>

        <RestaurantList
          key={`top-${selectedCuisine}-${loading}`}
          restaurants={topRatedRestaurants}
          loading={loading}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
        />
      </ScrollReveal>
    </div>
  );
}
