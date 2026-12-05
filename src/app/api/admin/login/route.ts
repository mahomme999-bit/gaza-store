import { cookies } from 'next/headers';
import { SESSION_COOKIE, createSessionToken, getAdminPassword, isAdmin, safeEqual } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ authenticated: await isAdmin() });
}

export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({ password: '' }));
  const expected = await getAdminPassword();
  if (typeof password !== 'string' || !password || !safeEqual(password, expected)) {
    await new Promise(r => setTimeout(r, 600)); // slow down guessing
    return Response.json({ error: 'كلمة المرور غير صحيحة' }, { status: 401 });
  }
  const { token, maxAge } = createSessionToken(expected);
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge });
  return Response.json({ ok: true });
}
