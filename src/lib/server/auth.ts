import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { readSettingsRow } from './db';

export const SESSION_COOKIE = 'gaza_admin';
const SESSION_HOURS = 12;

/**
 * Admin password priority:
 * 1. settings.admin_password in Supabase (if set)
 * 2. NEXT_PUBLIC_ADMIN_PASSWORD environment variable
 * 3. 123456
 * Only ever read on the server; never sent to the browser.
 */
export async function getAdminPassword(): Promise<string> {
  try {
    const row = await readSettingsRow();
    const fromDb = typeof row?.admin_password === 'string' ? row.admin_password.trim() : '';
    if (fromDb) return fromDb;
  } catch {
    // fall back to env/default when the column or table is not available
  }
  return process.env.NEXT_PUBLIC_ADMIN_PASSWORD?.trim() || '123456';
}

const sha = (s: string) => createHash('sha256').update(s).digest();

export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha(a), sha(b));
}

function secret(password: string): string {
  // Bound to the current password: changing it invalidates every open session.
  return `${process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'gaza-store'}::${password}`;
}

export function createSessionToken(password: string): { token: string; maxAge: number } {
  const maxAge = SESSION_HOURS * 3600;
  const exp = Math.floor(Date.now() / 1000) + maxAge;
  const sig = createHmac('sha256', secret(password)).update(String(exp)).digest('base64url');
  return { token: `${exp}.${sig}`, maxAge };
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const password = await getAdminPassword();
  const expected = createHmac('sha256', secret(password)).update(exp).digest('base64url');
  return safeEqual(sig, expected);
}

export function unauthorized() {
  return Response.json({ error: 'غير مصرح. يرجى تسجيل الدخول.' }, { status: 401 });
}
