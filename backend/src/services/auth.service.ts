import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export const authService = {
  async register(_input: RegisterInput): Promise<void> {},
  async login(_input: LoginInput): Promise<void> {},
  async refresh(): Promise<void> {},
  async logout(): Promise<void> {},
  async getCurrentUser(): Promise<void> {},
};
