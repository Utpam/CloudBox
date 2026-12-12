import type { Request, Response } from 'express';
import { authService } from '../services/auth.service.js';
import { ApiError } from '../utils/ApiError.js';
import {
  getRefreshCookieClearOptions,
  getRefreshCookieOptions,
  REFRESH_COOKIE_NAME,
} from '../utils/authCookies.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

// Returns the newly created user's public profile.
export const register = async (
  req: Request<Record<string, never>, unknown, RegisterInput>,
  res: Response,
): Promise<void> => {
  const user = await authService.register(req.body);
  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user },
  });
};

// Sends the refresh token only as an HttpOnly cookie.
export const login = async (
  req: Request<Record<string, never>, unknown, LoginInput>,
  res: Response,
): Promise<void> => {
  const { accessToken, refreshToken, user } = await authService.login(req.body);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { accessToken, user },
  });
};

// Rotates the refresh cookie and returns a new access token.
export const refresh = async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  try {
    const result = await authService.refresh(
      typeof refreshToken === 'string' ? refreshToken : undefined,
    );
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) {
      res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
    }

    throw error;
  }
};

// Revokes the presented session and clears the refresh cookie.
export const logout = async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  try {
    await authService.logout(typeof refreshToken === 'string' ? refreshToken : undefined);
  } finally {
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

// Returns the authenticated user's public profile.
export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  if (!req.authenticatedUserId) {
    throw new ApiError(401, 'Unauthorized');
  }

  const user = await authService.getCurrentUser(req.authenticatedUserId);
  res.status(200).json({
    success: true,
    message: 'User retrieved successfully',
    data: { user },
  });
};
