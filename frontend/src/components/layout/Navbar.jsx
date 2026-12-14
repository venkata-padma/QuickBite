import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Heart,
  MapPin,
  Menu,
  ShoppingBag,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import { ROLE_DASHBOARD_PATH } from "../../utils/constants.js";
import { EASE_PREMIUM } from "../animations/MotionPrimitives.jsx";
import Button from "../common/Button.jsx";

export default function Navbar() {
  const { user, isAuthenticated } = useAuth();
  const { itemCount, cartIconRef, cartBounceKey } = useCart();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState("All Cities");

  const handleCityChange = (e) => {
    const city = e.target.value;
    setSelectedCity(city);
    navigate(city === "All Cities" ? "/restaurants" : `/restaurants?city=${encodeURIComponent(city)}`);
  };

  const dashboardPath = user ? ROLE_DASHBOARD_PATH[user.role] : "/";

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="group flex items-center gap-2.5 shrink-0">
            <motion.div
              whileHover={{ rotate: -6, scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 320, damping: 18 }}
              className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm"
            >
              <UtensilsCrossed className="w-5 h-5" />
            </motion.div>
            <span className="font-heading text-xl font-bold text-charcoal tracking-tight">
              QuickBite
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream border border-border text-sm hover:border-primary/40 transition-colors">
            <MapPin className="w-4 h-4 text-primary shrink-0" />
            <select
              value={selectedCity}
              onChange={handleCityChange}
              aria-label="Select delivery city"
              className="bg-transparent text-charcoal font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="All Cities">All Cities</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Delhi">Delhi</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Pune">Pune</option>
            </select>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-charcoal">
          <Link to="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <Link to="/restaurants" className="hover:text-primary transition-colors">
            Restaurants
          </Link>
          {isAuthenticated && user?.role === "customer" && (
            <>
              <Link to="/orders" className="hover:text-primary transition-colors">
                My Orders
              </Link>
              <Link to="/wishlist" className="hover:text-primary transition-colors">
                Wishlist
              </Link>
            </>
          )}
          {isAuthenticated && user?.role !== "customer" && (
            <Link to={dashboardPath} className="text-primary font-semibold hover:underline">
              Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated && (
            <div className="relative">
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl border border-border bg-cream/60 hover:bg-cream text-charcoal transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <motion.span
                    key={unreadCount}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center"
                  >
                    {unreadCount}
                  </motion.span>
                )}
              </motion.button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: EASE_PREMIUM }}
                    className="absolute right-0 mt-2 w-80 bg-white border border-border rounded-2xl shadow-xl overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                      <span className="font-heading text-sm font-bold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-border">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-muted text-center">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => !n.isRead && markAsRead(n._id)}
                            className={`w-full text-left px-4 py-3 hover:bg-cream/60 transition-colors ${
                              n.isRead ? "bg-white" : "bg-cream/40"
                            }`}
                          >
                            <p className="text-xs font-semibold text-charcoal">{n.title}</p>
                            <p className="text-xs text-muted mt-0.5 line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {(!isAuthenticated || user?.role === "customer") && (
            <Link
              ref={cartIconRef}
              to="/cart"
              aria-label="Cart"
              title="Cart"
              className="relative p-2 rounded-xl border border-border bg-cream/60 hover:bg-cream text-charcoal transition-colors"
            >
              <motion.div
                key={`cart-bounce-${cartBounceKey}`}
                animate={
                  cartBounceKey > 0
                    ? { scale: [1, 1.28, 0.92, 1.08, 1], rotate: [0, -8, 6, 0] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.45, ease: EASE_PREMIUM }}
              >
                <ShoppingBag className="w-5 h-5 text-primary" />
              </motion.div>

              <AnimatePresence mode="popLayout">
                {itemCount > 0 && (
                  <motion.span
                    key={itemCount}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 450, damping: 20 }}
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center shadow-sm"
                  >
                    {itemCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          )}

          {isAuthenticated ? (
            <div className="hidden md:flex items-center">
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to={user?.role === "customer" ? "/profile" : dashboardPath}
                  aria-label="Profile"
                  title={user.name}
                  className="block p-2 rounded-xl border border-border bg-white hover:bg-cream text-charcoal transition-colors"
                >
                  <User className="w-5 h-5 text-primary" />
                </Link>
              </motion.div>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl border border-border text-charcoal"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            className="md:hidden overflow-hidden bg-white border-t border-border"
          >
            <div className="px-4 py-4 space-y-3">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-charcoal"
              >
                Home
              </Link>
              <Link
                to="/restaurants"
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-charcoal"
              >
                Restaurants
              </Link>
              {isAuthenticated ? (
                <>
                  {user?.role === "customer" ? (
                    <>
                      <Link
                        to="/orders"
                        onClick={() => setMobileOpen(false)}
                        className="block py-2 text-sm font-medium text-charcoal"
                      >
                        My Orders
                      </Link>
                      <Link
                        to="/wishlist"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2 py-2 text-sm font-medium text-charcoal"
                      >
                        <Heart className="w-4 h-4 text-primary" /> Wishlist
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setMobileOpen(false)}
                        className="block py-2 text-sm font-medium text-charcoal"
                      >
                        Profile & Addresses
                      </Link>
                    </>
                  ) : (
                    <Link
                      to={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="block py-2 text-sm font-semibold text-primary"
                    >
                      Open Dashboard
                    </Link>
                  )}
                </>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Register</Button>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
