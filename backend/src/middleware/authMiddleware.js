import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/generateToken.js";

/**
 * Verifies the Bearer JWT access token and attaches the active user to req.user.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Missing Bearer token.");
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    throw new ApiError(401, "Authentication required. Invalid token format.");
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    throw new ApiError(
      401,
      err.name === "TokenExpiredError" ? "Access token expired" : "Invalid access token"
    );
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, "User account no longer exists");
  }
  if (!user.isActive || user.isSuspended) {
    throw new ApiError(403, "Your account is suspended or inactive");
  }

  req.user = user;
  next();
});

/**
 * Attaches req.user if a valid Bearer token is present, otherwise continues as guest.
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id);
    if (user && user.isActive && !user.isSuspended) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens so public routes stay accessible
  }
  next();
});
