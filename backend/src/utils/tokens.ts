import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Signs a 15-minute JWT with the user's ID as its subject.
export const createAccessToken = (userId: string): string =>
  jwt.sign({ sub: userId, type: 'access' }, env.JWT_ACCESS_SECRET, {
    expiresIn: 15 * 60,
    algorithm: 'HS256',
  });

// Generates an opaque refresh token using cryptographically secure randomness.
export const createRefreshToken = (): string => randomBytes(32).toString('base64url');

// Hashes refresh tokens before they are persisted.
export const hashRefreshToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
