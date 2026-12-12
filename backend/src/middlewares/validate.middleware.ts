import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';

// Validates the request body and replaces it with the parsed data.
export const validateBody = (schema: z.ZodType): RequestHandler => (req, _res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return next(new ApiError(400, 'Request validation failed', result.error.flatten()));
  }

  req.body = result.data;
  next();
};
