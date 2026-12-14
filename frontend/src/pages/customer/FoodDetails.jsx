import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Clock,
  Flame,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Store,
  Tag,
} from "lucide-react";
import { foodService } from "../../services/foodService.js";
import { FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { getDishVideoUrl } from "../../utils/dishVideo.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import {
  EASE_PREMIUM,
  ScrollReveal,
  Tilt3DCard,
  fadeInUp,
  staggerContainer,
} from "../../components/animations/MotionPrimitives.jsx";
import { AnimatedQuantityValue } from "../../components/animations/CartAnimation.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import FoodList from "../../components/food/FoodList.jsx";

const PREP_PREFERENCES = ["Chef Standard", "Mild Spice", "Extra Crisp / Sauce"];

export default function FoodDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { cart, addItem, updateQuantity, triggerFlyToCart } = useCart();
  const { showToast } = useNotifications();
  const prefersReducedMotion = useReducedMotion();

  const [food, setFood] = useState(null);
  const [relatedFoods, setRelatedFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedQty, setSelectedQty] = useState(1);
  const [selectedPref, setSelectedPref] = useState(PREP_PREFERENCES[0]);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [detailsRevealed, setDetailsRevealed] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setVideoReady(false);
    setDetailsRevealed(Boolean(prefersReducedMotion));

    const loadFood = async () => {
      setLoading(true);
      try {
        const item = await foodService.getFoodById(id);
        setFood(item);

        if (item?.restaurant?._id) {
          const listRes = await foodService.getFoods({
            restaurant: item.restaurant._id,
            limit: 4,
          });
          setRelatedFoods((listRes.foods || []).filter((f) => f._id !== item._id).slice(0, 3));
        }
      } catch {
        showToast("Unable to load dish details", "error");
      } finally {
        setLoading(false);
      }
    };

    loadFood();
  }, [id, prefersReducedMotion, showToast]);

  useEffect(() => {
    if (loading || !food || detailsRevealed) return undefined;
    const fallbackTimer = setTimeout(() => {
      setDetailsRevealed(true);
    }, 450);
    return () => clearTimeout(fallbackTimer);
  }, [loading, food, detailsRevealed]);

  const cartItem = (cart?.items || []).find(
    (item) => (item.food?._id || item.food) === food?._id
  );
  const cartQuantity = cartItem?.quantity || 0;

  const handleAddFromDetails = async (targetFood = food, qty = selectedQty, el = imgRef.current) => {
    if (!isAuthenticated) {
      navigate("/login");
      return { added: false };
    }
    if (user?.role !== "customer") {
      showToast("Only customer accounts can add items to a cart.", "error");
      return { added: false };
    }

    setAdding(true);
    try {
      const res = await addItem(targetFood._id, qty);
      if (res.added) {
        triggerFlyToCart(el, targetFood.image || FALLBACK_FOOD_IMAGE);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1800);
        showToast(`${targetFood.name} added to cart`, "success");
      }
      return res;
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to add item", "error");
      return { added: false };
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <Loader label="Loading dish details..." />
      </div>
    );
  }

  if (!food) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h2 className="font-heading text-2xl font-bold text-charcoal mb-3">Dish not found</h2>
        <Button onClick={() => navigate("/restaurants")}>Back to Restaurants</Button>
      </div>
    );
  }

  const effectivePrice =
    food.discountPrice !== null && food.discountPrice !== undefined
      ? food.discountPrice
      : food.price;
  const hasDiscount = effectivePrice < food.price;
  const dishVideoUrl = getDishVideoUrl(food);

  const handleVideoProgress = (e) => {
    const videoEl = e.currentTarget;
    if (!detailsRevealed && (videoEl.currentTime >= 0.3 || videoEl.readyState >= 3)) {
      setDetailsRevealed(true);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-charcoal transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Clean culinary video showcase synced with subtle 3D perspective */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, x: 18 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 0.5, ease: EASE_PREMIUM }}
          className="lg:col-span-6"
        >
          <Tilt3DCard maxTilt={4}>
            <div className="relative rounded-3xl overflow-hidden border border-border shadow-xl aspect-[4/3] bg-cream">
              <img
                ref={imgRef}
                src={food.image || FALLBACK_FOOD_IMAGE}
                alt={food.name}
                className="w-full h-full object-cover"
              />
              {!prefersReducedMotion && (
                <video
                  src={dishVideoUrl}
                  poster={food.image || FALLBACK_FOOD_IMAGE}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  onLoadedData={() => setVideoReady(true)}
                  onTimeUpdate={handleVideoProgress}
                  onError={() => {
                    setVideoReady(false);
                    setDetailsRevealed(true);
                  }}
                  className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-500 ease-out ${
                    videoReady ? "opacity-100" : "opacity-0"
                  }`}
                />
              )}
            </div>
          </Tilt3DCard>
        </motion.div>

        {/* Staggered Dish Info & Interactive Controls synchronized with culinary clip */}
        <motion.div
          variants={staggerContainer}
          initial={prefersReducedMotion ? "visible" : "hidden"}
          animate={detailsRevealed || prefersReducedMotion ? "visible" : "hidden"}
          className="lg:col-span-6 space-y-6"
        >
          <motion.div variants={fadeInUp} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className={`px-2.5 py-1 rounded-full border ${
                  food.isVeg
                    ? "bg-success/10 text-success border-success/25"
                    : "bg-primary/10 text-primary border-primary/25"
                }`}
              >
                {food.isVeg ? "Pure Veg" : "Non-Veg"}
              </span>
              {food.isPopular && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary/15 text-primary">
                  <Flame className="w-3.5 h-3.5" /> Popular
                </span>
              )}
              {food.category?.name && (
                <span className="px-3 py-1 rounded-full bg-white border border-border text-muted">
                  {food.category.name}
                </span>
              )}
              {food.restaurant && (
                <Link
                  to={`/restaurants/${food.restaurant._id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/15 transition-colors"
                >
                  <Store className="w-3.5 h-3.5" />
                  {food.restaurant.name}
                </Link>
              )}
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-charcoal leading-tight">
              {food.name}
            </h1>
          </motion.div>

          <motion.div variants={fadeInUp} className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-success/10 text-success text-sm font-bold">
              <Star className="w-4 h-4 fill-success" />
              {Number(food.rating || 4.5).toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm text-charcoal">
              <Clock className="w-4 h-4 text-secondary" />
              {food.preparationTime || 20} mins prep
            </span>
            <span className="text-sm text-muted">
              {food.totalOrdered || 0}+ orders placed
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                food.isAvailable ? "bg-cream text-charcoal border border-border" : "bg-red-50 text-red-700"
              }`}
            >
              {food.isAvailable ? "Freshly Available" : "Currently Out of Stock"}
            </span>
          </motion.div>

          <motion.p variants={fadeInUp} className="text-base text-muted leading-relaxed">
            {food.description ||
              "Prepared fresh to order using carefully sourced ingredients and signature house spices."}
          </motion.p>

          <motion.div variants={fadeInUp} className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Preparation Style
            </p>
            <div className="flex flex-wrap gap-2">
              {PREP_PREFERENCES.map((pref) => {
                const active = selectedPref === pref;
                return (
                  <motion.button
                    key={pref}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setSelectedPref(pref)}
                    className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? "bg-primary text-white border-primary shadow-sm"
                        : "bg-white text-charcoal border-border hover:bg-cream"
                    }`}
                  >
                    {pref}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>

          <motion.div variants={fadeInUp} className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Ingredients & Highlights
            </p>
            <div className="flex flex-wrap gap-2">
              {(food.tags?.length > 0
                ? food.tags
                : [
                    food.isVeg ? "Vegetarian" : "Protein Rich",
                    "Freshly Cooked",
                    `${food.preparationTime || 20}m Prep`,
                  ]
              ).map((tag) => (
                <motion.span
                  key={tag}
                  whileHover={{ y: -2 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-border text-xs font-medium text-charcoal shadow-sm cursor-default"
                >
                  <Tag className="w-3 h-3 text-secondary" />
                  {tag}
                </motion.span>
              ))}
            </div>
          </motion.div>

          <motion.div
            variants={fadeInUp}
            className="bg-white border border-border rounded-2xl p-5 shadow-sm space-y-4"
          >
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline gap-2.5">
                <span className="font-heading text-3xl font-extrabold text-charcoal">
                  {formatCurrency(effectivePrice)}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-muted line-through">
                    {formatCurrency(food.price)}
                  </span>
                )}
              </div>
              {hasDiscount && (
                <span className="px-2.5 py-1 rounded-full bg-success/10 text-success text-xs font-bold">
                  Save {formatCurrency(food.price - effectivePrice)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {cartQuantity > 0 ? (
                <>
                  <div className="inline-flex items-center rounded-xl border border-primary/30 bg-primary/10">
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      type="button"
                      onClick={() => updateQuantity(food._id, cartQuantity - 1)}
                      className="p-3 text-primary hover:bg-primary/15 rounded-l-xl"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </motion.button>
                    <AnimatedQuantityValue
                      value={cartQuantity}
                      className="font-heading text-base font-bold text-primary px-2"
                    />
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      type="button"
                      onClick={() => updateQuantity(food._id, cartQuantity + 1)}
                      className="p-3 text-primary hover:bg-primary/15 rounded-r-xl"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </motion.button>
                  </div>

                  <Link to="/cart" className="flex-1">
                    <Button className="w-full" size="lg">
                      <ShoppingBag className="w-4 h-4" />
                      Go to Cart
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center rounded-xl border border-border bg-cream/60">
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      type="button"
                      onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                      className="p-3 text-charcoal hover:text-primary"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </motion.button>
                    <AnimatedQuantityValue
                      value={selectedQty}
                      className="text-sm font-bold text-charcoal px-2"
                    />
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      type="button"
                      onClick={() => setSelectedQty((q) => Math.min(20, q + 1))}
                      className="p-3 text-charcoal hover:text-primary"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </motion.button>
                  </div>

                  <Button
                    size="lg"
                    className="flex-1"
                    disabled={!food.isAvailable || adding}
                    loading={adding}
                    onClick={() => handleAddFromDetails(food, selectedQty, imgRef.current)}
                  >
                    <AnimatePresence mode="wait">
                      {justAdded ? (
                        <motion.span
                          key="added"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="inline-flex items-center gap-2"
                        >
                          <Check className="w-4 h-4" /> Added to Cart
                        </motion.span>
                      ) : (
                        <motion.span
                          key="add"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="inline-flex items-center gap-2"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          Add to Cart • {formatCurrency(effectivePrice * selectedQty)}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>

      {relatedFoods.length > 0 && (
        <ScrollReveal className="pt-6 border-t border-border space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-2xl font-bold text-charcoal">
              More from {food.restaurant?.name}
            </h2>
            <Link
              to={`/restaurants/${food.restaurant?._id}`}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Full Menu
            </Link>
          </div>
          <FoodList
            foods={relatedFoods}
            onAddToCart={(relFood, el) => handleAddFromDetails(relFood, 1, el)}
            showRestaurant={false}
          />
        </ScrollReveal>
      )}
    </div>
  );
}
