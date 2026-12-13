import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { ROLE_DASHBOARD_PATH } from "../utils/constants.js";
import Loader from "../components/common/Loader.jsx";

export default function RoleBasedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <Loader fullScreen label="Verifying permissions..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARD_PATH[user.role] || "/"} replace />;
  }

  return <Outlet />;
}
