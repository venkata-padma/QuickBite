import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getRefreshCookieOptions } from "../utils/generateToken.js";
import {
  loginUser,
  logoutUser,
  refreshUserSession,
  registerUser,
  requestPasswordReset,
  resetUserPassword,
} from "../services/authService.js";

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await registerUser(req.body);

  res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

  res
    .status(201)
    .json(new ApiResponse(201, { user, accessToken }, "Account registered successfully"));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, accessToken, refreshToken } = await loginUser(email, password);

  res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

  res
    .status(200)
    .json(new ApiResponse(200, { user, accessToken }, "Logged in successfully"));
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  const { user, accessToken, refreshToken } = await refreshUserSession(token);

  res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

  res
    .status(200)
    .json(new ApiResponse(200, { user, accessToken }, "Session refreshed"));
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user?._id);
  res.clearCookie("refreshToken", getRefreshCookieOptions());
  res.status(200).json(new ApiResponse(200, null, "Logged out successfully"));
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, { user: req.user }, "Current user fetched"));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.body.email);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        "If an account exists with this email, password reset instructions have been generated."
      )
    );
});

export const resetPassword = asyncHandler(async (req, res) => {
  await resetUserPassword(req.body.token, req.body.password);
  res.status(200).json(new ApiResponse(200, null, "Password reset successfully"));
});
