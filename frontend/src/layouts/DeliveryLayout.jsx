import {
  Bike,
  History,
  LayoutDashboard,
  PackageCheck,
} from "lucide-react";
import DashboardLayout from "../components/layout/DashboardLayout.jsx";

const DELIVERY_LINKS = [
  { to: "/delivery/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/delivery/available", label: "Available Requests", icon: Bike },
  { to: "/delivery/active", label: "Active Delivery", icon: PackageCheck },
  { to: "/delivery/history", label: "Delivery History", icon: History },
];

export default function DeliveryLayout() {
  return <DashboardLayout links={DELIVERY_LINKS} roleLabel="Delivery Partner" />;
}
