import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Heart,
  LogOut,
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
import Button from "../common/Button.jsx";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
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

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const dashboardPath = user ? ROLE_DASHBOARD_PATH[user.role] : "/";

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <span className="font-heading text-xl font-bold text-charcoal tracking-tight">
              QuickBite
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream border border-border text-sm">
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
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl border border-border bg-cream/60 hover:bg-cream text-charcoal"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-border rounded-2xl shadow-xl overflow-hidden z-50">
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
                </div>
              )}
            </div>
          )}

          {(!isAuthenticated || user?.role === "customer") && (
            <Link
              to="/cart"
              className="relative inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-cream/60 hover:bg-cream text-sm font-semibold text-charcoal"
            >
              <ShoppingBag className="w-4 h-4 text-primary" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-primary text-white text-xs font-bold">
                  {itemCount}
                </span>
              )}
            </Link>
          )}

          {isAuthenticated ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to={user?.role === "customer" ? "/profile" : dashboardPath}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-white hover:bg-cream text-sm font-medium text-charcoal"
              >
                <User className="w-4 h-4 text-primary" />
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl border border-border bg-white hover:bg-cream text-muted hover:text-charcoal"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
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

      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-border px-4 py-4 space-y-3">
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
              <Button variant="outline" className="w-full" onClick={handleLogout}>
                Logout
              </Button>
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
      )}
    </header>
  );
}
