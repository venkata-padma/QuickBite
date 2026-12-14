import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute.jsx";
import RoleBasedRoute from "./RoleBasedRoute.jsx";

import CustomerLayout from "../layouts/CustomerLayout.jsx";
import RestaurantLayout from "../layouts/RestaurantLayout.jsx";
import DeliveryLayout from "../layouts/DeliveryLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";

import Login from "../pages/auth/Login.jsx";
import Register from "../pages/auth/Register.jsx";
import ForgotPassword from "../pages/auth/ForgotPassword.jsx";

import Home from "../pages/customer/Home.jsx";
import Restaurants from "../pages/customer/Restaurants.jsx";
import RestaurantDetails from "../pages/customer/RestaurantDetails.jsx";
import FoodDetails from "../pages/customer/FoodDetails.jsx";
import Cart from "../pages/customer/Cart.jsx";
import Checkout from "../pages/customer/Checkout.jsx";
import MyOrders from "../pages/customer/MyOrders.jsx";
import OrderTracking from "../pages/customer/OrderTracking.jsx";
import Profile from "../pages/customer/Profile.jsx";
import Wishlist from "../pages/customer/Wishlist.jsx";

import RestaurantDashboard from "../pages/restaurant/RestaurantDashboard.jsx";
import MenuManagement from "../pages/restaurant/MenuManagement.jsx";
import FoodManagement from "../pages/restaurant/FoodManagement.jsx";
import IncomingOrders from "../pages/restaurant/IncomingOrders.jsx";
import SalesReports from "../pages/restaurant/SalesReports.jsx";

import DeliveryDashboard from "../pages/delivery/DeliveryDashboard.jsx";
import AvailableDeliveries from "../pages/delivery/AvailableDeliveries.jsx";
import ActiveDelivery from "../pages/delivery/ActiveDelivery.jsx";
import DeliveryHistory from "../pages/delivery/DeliveryHistory.jsx";

import AdminDashboard from "../pages/admin/AdminDashboard.jsx";
import UserManagement from "../pages/admin/UserManagement.jsx";
import RestaurantManagement from "../pages/admin/RestaurantManagement.jsx";
import OrderManagement from "../pages/admin/OrderManagement.jsx";
import DeliveryManagement from "../pages/admin/DeliveryManagement.jsx";
import Reports from "../pages/admin/Reports.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public & Customer Storefront */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurants/:id" element={<RestaurantDetails />} />
        <Route path="/foods/:id" element={<FoodDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Protected Customer Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleBasedRoute allowedRoles={["customer"]} />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/orders/:id" element={<OrderTracking />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/wishlist" element={<Wishlist />} />
          </Route>
        </Route>
      </Route>

      {/* Restaurant Owner Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleBasedRoute allowedRoles={["restaurant_owner"]} />}>
          <Route path="/restaurant" element={<RestaurantLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<RestaurantDashboard />} />
            <Route path="menu" element={<MenuManagement />} />
            <Route path="foods" element={<FoodManagement />} />
            <Route path="orders" element={<IncomingOrders />} />
            <Route path="reports" element={<SalesReports />} />
          </Route>
        </Route>
      </Route>

      {/* Delivery Partner Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleBasedRoute allowedRoles={["delivery_partner"]} />}>
          <Route path="/delivery" element={<DeliveryLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DeliveryDashboard />} />
            <Route path="available" element={<AvailableDeliveries />} />
            <Route path="active" element={<ActiveDelivery />} />
            <Route path="history" element={<DeliveryHistory />} />
          </Route>
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleBasedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="restaurants" element={<RestaurantManagement />} />
            <Route path="orders" element={<OrderManagement />} />
            <Route path="deliveries" element={<DeliveryManagement />} />
            <Route path="reports" element={<Reports />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
