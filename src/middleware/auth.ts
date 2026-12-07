import type { Request, Response, NextFunction } from 'express';
import { getSupabaseClient } from '../db/supabase.ts';

export interface SupabaseAuthUser {
  uid: string;
  email: string;
  name: string | null;
  emailVerified?: boolean;
}

export interface AuthRequest extends Request {
  user?: SupabaseAuthUser;
  accessToken?: string;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing Supabase access token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Missing Supabase access token.' });
    return;
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    res.status(503).json({ error: 'Supabase authentication service is not configured.' });
    return;
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired Supabase session.' });
      return;
    }

    const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
    const displayName =
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : typeof meta.name === 'string' && meta.name.trim()
          ? meta.name.trim()
          : null;

    const normalizedEmail = data.user.email
      ? data.user.email.trim().toLowerCase()
      : `${data.user.id}@users.local`;

    req.user = {
      uid: data.user.id,
      email: normalizedEmail,
      name: displayName,
      emailVerified: Boolean(data.user.email_confirmed_at),
    };
    req.accessToken = token;
    next();
  } catch (err) {
    console.error('Error verifying Supabase access token:', err);
    res.status(401).json({ error: 'Unauthorized: Unable to verify Supabase session.' });
  }
};
