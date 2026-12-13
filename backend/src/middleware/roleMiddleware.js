import ApiError from "../utils/ApiError.js";

/**
 * Enforces role-based authorization on backend API routes.
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Role '${req.user.role}' is not permitted to perform this action.`
        )
      );
    }

    next();
  };
};
