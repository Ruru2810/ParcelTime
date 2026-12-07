import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const EPHEMERAL_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: 'resident' | 'admin' | 'staff';
  isActive: boolean;
  societyId: number | null;
  isDemoSession: boolean;
}

export interface AuthRequest extends Request {
  currentUser?: AuthenticatedUser;
}

export function signDemoToken(uid: string, role: 'resident' | 'admin' | 'staff'): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
      demo: true,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', EPHEMERAL_SECRET)
    .update(payload)
    .digest('base64url');
  return `ptdemo.${payload}.${sig}`;
}

function verifyDemoToken(token: string): { uid: string; role: 'resident' | 'admin' | 'staff' } | null {
  if (!token.startsWith('ptdemo.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', EPHEMERAL_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.demo || !decoded.uid || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    if (!['resident', 'admin', 'staff'].includes(decoded.role)) {
      return null;
    }
    return { uid: decoded.uid, role: decoded.role };
  } catch {
    return null;
  }
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication token is missing.' });
  }

  // 1. Check server-signed Demo Sandbox Bearer token
  const demoClaims = verifyDemoToken(token);
  if (demoClaims) {
    try {
      const [dbUser] = await db
        .select()
        .from(users)
        .where(eq(users.uid, demoClaims.uid))
        .limit(1);

      if (!dbUser || !dbUser.isActive) {
        return res.status(403).json({ error: 'Demo user account is unavailable or deactivated.' });
      }

      req.currentUser = {
        id: dbUser.id,
        uid: dbUser.uid,
        email: dbUser.email,
        fullName: dbUser.fullName,
        phone: dbUser.phone,
        role: dbUser.role as 'resident' | 'admin' | 'staff',
        isActive: dbUser.isActive,
        societyId: dbUser.societyId,
        isDemoSession: true,
      };
      return next();
    } catch (error) {
      console.error('Demo auth lookup failed:', error);
      return res.status(500).json({ error: 'Failed to verify session.' });
    }
  }

  // 2. Verify Firebase ID token
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    const email = decodedToken.email || `${decodedToken.uid}@parceltime.in`;
    const displayName = decodedToken.name || email.split('@')[0];

    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.uid, decodedToken.uid))
      .limit(1);

    let dbUser = existing;
    if (!dbUser) {
      const result = await db
        .insert(users)
        .values({
          uid: decodedToken.uid,
          email,
          fullName: displayName,
          role: 'resident',
          isActive: true,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email },
        })
        .returning();
      dbUser = result[0];
    }

    if (!dbUser.isActive) {
      return res.status(403).json({ error: 'Your account has been deactivated by society administration.' });
    }

    req.currentUser = {
      id: dbUser.id,
      uid: dbUser.uid,
      email: dbUser.email,
      fullName: dbUser.fullName,
      phone: dbUser.phone,
      role: dbUser.role as 'resident' | 'admin' | 'staff',
      isActive: dbUser.isActive,
      societyId: dbUser.societyId,
      isDemoSession: false,
    };
    return next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
  }
}

export function requireRole(...allowedRoles: Array<'resident' | 'admin' | 'staff'>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.currentUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      return res.status(403).json({
        error: `Access denied. Requires ${allowedRoles.join(' or ')} permissions.`,
      });
    }
    return next();
  };
}
