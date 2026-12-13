import crypto from "crypto";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyRefreshToken,
} from "../utils/generateToken.js";

const issueSessionTokens = async (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

export const registerUser = async (payload) => {
  const existing = await User.findOne({ email: payload.email });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const user = await User.create({
    name: payload.name,
    email: payload.email,
    password: payload.password,
    phone: payload.phone || "",
    role: payload.role || "customer",
    deliveryProfile:
      payload.role === "delivery_partner"
        ? {
            vehicleType: payload.vehicleType || "Bike",
            vehicleNumber: payload.vehicleNumber || "",
            isAvailable: true,
          }
        : undefined,
  });

  const tokens = await issueSessionTokens(user);
  const safeUser = await User.findById(user._id);

  return { user: safeUser, ...tokens };
};

export const loginUser = async (email, password) => {
  const user = await User.findOne({ email }).select("+password +refreshTokenHash");
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (!user.isActive || user.isSuspended) {
    throw new ApiError(403, "Your account is suspended or inactive");
  }

  const tokens = await issueSessionTokens(user);
  const safeUser = await User.findById(user._id);

  return { user: safeUser, ...tokens };
};

export const refreshUserSession = async (incomingRefreshToken) => {
  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token missing");
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingRefreshToken);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const user = await User.findById(decoded.id).select("+refreshTokenHash");
  if (!user || !user.refreshTokenHash) {
    throw new ApiError(401, "Refresh session not found");
  }

  if (user.refreshTokenHash !== hashToken(incomingRefreshToken)) {
    throw new ApiError(401, "Refresh token has been invalidated");
  }

  if (!user.isActive || user.isSuspended) {
    throw new ApiError(403, "Your account is suspended or inactive");
  }

  const tokens = await issueSessionTokens(user);
  const safeUser = await User.findById(user._id);

  return { user: safeUser, ...tokens };
};

export const logoutUser = async (userId) => {
  if (!userId) return;
  await User.findByIdAndUpdate(userId, { refreshTokenHash: null });
};

export const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    // Return uniform response to prevent user enumeration
    return { resetToken: null };
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  user.passwordResetToken = hashToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  return {
    resetToken: process.env.NODE_ENV === "production" ? null : rawToken,
  };
};

export const resetUserPassword = async (token, newPassword) => {
  const hashed = hashToken(token);
  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) {
    throw new ApiError(400, "Password reset token is invalid or has expired");
  }

  user.password = newPassword;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  user.refreshTokenHash = null;
  await user.save();
};
