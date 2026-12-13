import {
  BarChart3,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  Utensils,
} from "lucide-react";
import DashboardLayout from "../components/layout/DashboardLayout.jsx";

const RESTAURANT_LINKS = [
  { to: "/restaurant/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/restaurant/orders", label: "Incoming Orders", icon: ClipboardList },
  { to: "/restaurant/menu", label: "Menu & Categories", icon: FolderKanban },
  { to: "/restaurant/foods", label: "Food Items", icon: Utensils },
  { to: "/restaurant/reports", label: "Sales Reports", icon: BarChart3 },
];

export default function RestaurantLayout() {
  return <DashboardLayout links={RESTAURANT_LINKS} roleLabel="Restaurant" />;
}
