import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { BaseError } from '../utils/baseError.js';
import { HTTP_STATUS } from '../utils/statusCodes.js';
import { logger } from '../utils/logger.js';

const JWT_SECRET = process.env.JWT_SECRET || "hiranya-secret-key-2026";

export const protect = (req: Request, res: Response, next: NextFunction) => {
  // --- AUTH DISABLED FOR NOW ---
  (req as any).user = { id: 'disabled-auth-mock-user', role: 'admin' };
  return next();
  // -----------------------------
  
  let token;

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader!.startsWith('Bearer')) {
    token = authHeader!.split(' ')[1];
  }

  if (!token) {
    return next(new BaseError('Not authorized to access this route', HTTP_STATUS.UNAUTHORIZED));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    (req as any).user = decoded;
    next();
  } catch (err) {
    logger.error({ err }, "JWT Verification failed");
    return next(new BaseError('Not authorized to access this route', HTTP_STATUS.UNAUTHORIZED));
  }
};
