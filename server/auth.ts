import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getSupabase, TABLE_MAP, formatRow } from './supabase.ts';

const JWT_SECRET = process.env.JWT_SECRET || 'vaa-nanba-super-secure-production-jwt-token-key-2026';

export interface AuthUser {
  id: string;
  name: string;
  role: 'admin' | 'cashier' | 'kitchen' | 'waiter';
  employeeId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function generateToken(user: AuthUser): string {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role,
      employeeId: user.employeeId,
    },
    JWT_SECRET,
    { expiresIn: '48h' }
  );
}

export function verifyToken(token: string): AuthUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthUser;
  } catch {
    return null;
  }
}

export async function hashPassword(plain: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
}

export async function verifyAndMigratePassword(
  plain: string,
  stored: string,
  staffId: string
): Promise<boolean> {
  if (!stored) return false;

  const isBcrypt = stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$');

  if (isBcrypt) {
    return bcrypt.compare(plain, stored);
  }

  // Plaintext match -> Auto-migrate to bcrypt hash in DB
  if (plain === stored) {
    try {
      const newHash = await hashPassword(plain);
      const client = getSupabase();
      const { data: current } = await client
        .from('staff')
        .select('data')
        .eq('id', staffId)
        .single();

      if (current && current.data) {
        const updatedData = { ...current.data, password: newHash };
        await client
          .from('staff')
          .update({ data: updatedData, updated_at: new Date().toISOString() })
          .eq('id', staffId);
        console.log(`[Auth] Auto-migrated plaintext password for staff ${staffId} to bcrypt`);
      }
    } catch (err) {
      console.warn(`[Auth] Failed to auto-migrate password for ${staffId}:`, err);
    }
    return true;
  }

  return false;
}

export function sanitizeStaff(staffObj: any) {
  if (!staffObj) return null;
  const clone = { ...staffObj };
  delete clone.password;
  delete clone.passwordHash;
  delete clone.hash;
  delete clone.password_hash;
  delete clone.salt;
  return clone;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (typeof req.query.token === 'string') {
    // For SSE EventSource connections
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required', code: 'UNAUTHORIZED' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token', code: 'INVALID_TOKEN' });
  }

  req.user = decoded;
  next();
}

export function requireRole(allowedRoles: Array<'admin' | 'cashier' | 'kitchen' | 'waiter'>) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    }
    // Admin has access to all routes
    if (req.user.role === 'admin' || allowedRoles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({
      error: `Forbidden: role '${req.user.role}' is not permitted for this action`,
      code: 'FORBIDDEN',
    });
  };
}
