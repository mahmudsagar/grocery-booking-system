import type { RequestHandler } from 'express';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export const authenticate: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      sub: string;
      email: string;
      role: string;
    };
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role as Role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
};
