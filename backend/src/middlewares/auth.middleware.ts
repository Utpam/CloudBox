import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

declare global {
  namespace Express {
    interface Request {
      authenticatedUserId?: string;
    }
  }
}

const unauthorized = (): ApiError => new ApiError(401, 'Unauthorized');

// Verifies an access JWT and attaches its UUID subject to the request.
export const authenticate: RequestHandler = (req, _res, next) => {
  const authorization = req.get('authorization');
  const bearerMatch = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!bearerMatch) {
    return next(unauthorized());
  }

  let payload: string | JwtPayload;
  try {
    payload = jwt.verify(bearerMatch[1], env.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
    });
  } catch {
    return next(unauthorized());
  }

  const userId = z.string().uuid().safeParse(typeof payload === 'string' ? undefined : payload.sub);
  if (
    typeof payload === 'string'
    || !userId.success
    || payload.type !== 'access'
    || typeof payload.iat !== 'number'
    || typeof payload.exp !== 'number'
    || payload.exp <= payload.iat
  ) {
    return next(unauthorized());
  }

  req.authenticatedUserId = userId.data;
  next();
};
