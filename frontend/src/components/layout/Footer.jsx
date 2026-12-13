import { Link } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-charcoal text-cream mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <span className="font-heading text-xl font-bold text-white">QuickBite</span>
          </div>
          <p className="text-sm text-cream/75 leading-relaxed">
            Crafted meals from neighborhood kitchens, delivered warm and fast to your doorstep.
          </p>
        </div>

        <div>
          <h4 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-3">
            Explore
          </h4>
          <ul className="space-y-2 text-sm text-cream/75">
            <li>
              <Link to="/restaurants" className="hover:text-white">
                Browse Restaurants
              </Link>
            </li>
            <li>
              <Link to="/orders" className="hover:text-white">
                Track Orders
              </Link>
            </li>
            <li>
              <Link to="/wishlist" className="hover:text-white">
                Saved Favorites
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-3">
            Partner With Us
          </h4>
          <ul className="space-y-2 text-sm text-cream/75">
            <li>
              <Link to="/register" className="hover:text-white">
                Register Restaurant
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-white">
                Become a Delivery Partner
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-3">
            Platform
          </h4>
          <p className="text-sm text-cream/75">
            Built with MongoDB, Express, React, Node.js, and Socket.IO.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-cream/60">
        © {new Date().getFullYear()} QuickBite Food Delivery Platform. All rights reserved.
      </div>
    </footer>
  );
}
