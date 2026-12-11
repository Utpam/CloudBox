import type { Request, Response } from 'express';
import { authService } from '../services/auth.service.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export const register = async (
  req: Request<Record<string, never>, unknown, RegisterInput>,
  res: Response,
): Promise<void> => {
  await authService.register(req.body);
  res.status(501).json({ message: 'Registration is not implemented yet' });
};

export const login = async (
  req: Request<Record<string, never>, unknown, LoginInput>,
  res: Response,
): Promise<void> => {
  await authService.login(req.body);
  res.status(501).json({ message: 'Login is not implemented yet' });
};

export const refresh = async (_req: Request, res: Response): Promise<void> => {
  await authService.refresh();
  res.status(501).json({ message: 'Token refresh is not implemented yet' });
};

export const logout = async (_req: Request, res: Response): Promise<void> => {
  await authService.logout();
  res.status(501).json({ message: 'Logout is not implemented yet' });
};

export const getCurrentUser = async (_req: Request, res: Response): Promise<void> => {
  await authService.getCurrentUser();
  res.status(501).json({ message: 'Current user lookup is not implemented yet' });
};
