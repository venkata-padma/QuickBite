export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

export const ORDER_STATUS_STEPS = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY_FOR_PICKUP",
  "PICKED_UP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export const ORDER_STATUS_META = {
  PENDING: { label: "Pending", color: "bg-secondary/15 text-secondary border-secondary/30" },
  CONFIRMED: { label: "Confirmed", color: "bg-primary/10 text-primary border-primary/25" },
  PREPARING: { label: "Preparing", color: "bg-secondary/15 text-secondary border-secondary/30" },
  READY_FOR_PICKUP: {
    label: "Ready for Pickup",
    color: "bg-primary/15 text-primary border-primary/30",
  },
  PICKED_UP: { label: "Picked Up", color: "bg-charcoal/10 text-charcoal border-charcoal/20" },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    color: "bg-secondary/20 text-primary border-secondary/40",
  },
  DELIVERED: { label: "Delivered", color: "bg-success/15 text-success border-success/30" },
  REJECTED: { label: "Rejected", color: "bg-red-50 text-red-700 border-red-200" },
  CANCELLED: { label: "Cancelled", color: "bg-stone-100 text-muted border-border" },
};

export const ROLE_DASHBOARD_PATH = {
  customer: "/",
  restaurant_owner: "/restaurant/dashboard",
  delivery_partner: "/delivery/dashboard",
  admin: "/admin/dashboard",
};

export const CUISINE_FILTERS = [
  "All",
  "Indian",
  "Italian",
  "Chinese",
  "Burgers",
  "Pizza",
  "Biryani",
  "Desserts",
  "Healthy",
];

export const FALLBACK_FOOD_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80";

export const FALLBACK_RESTAURANT_BANNER =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80";
