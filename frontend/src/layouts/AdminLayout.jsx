import {
  BarChart3,
  Bike,
  ClipboardList,
  LayoutDashboard,
  Store,
  Users,
} from "lucide-react";
import DashboardLayout from "../components/layout/DashboardLayout.jsx";

const ADMIN_LINKS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/restaurants", label: "Restaurants", icon: Store },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/deliveries", label: "Deliveries", icon: Bike },
  { to: "/admin/reports", label: "Revenue & Payments", icon: BarChart3 },
];

export default function AdminLayout() {
  return <DashboardLayout links={ADMIN_LINKS} roleLabel="Admin" />;
}
