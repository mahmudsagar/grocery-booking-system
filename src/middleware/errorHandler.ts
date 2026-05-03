import type { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { env } from '../config/env';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly payload?: Record<string, unknown>,
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const errorHandler: ErrorRequestHandler = (
  err,
  _req,
  res,
  _next,
): void => {
  if (env.NODE_ENV !== 'production') {
    console.error(err);
  }

  if (err instanceof AppError) {
    if (err.payload) {
      res.status(err.statusCode).json({ error: err.message, ...err.payload });
      return;
    }
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'Already exists' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Not found' });
      return;
    }
  }

  res.status(500).json({ error: 'Internal server error' });
};
