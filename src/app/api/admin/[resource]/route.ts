import { cookies } from 'next/headers';
import { SESSION_COOKIE, createSessionToken, isAdmin, unauthorized } from '@/lib/server/auth';
import { db, errorMessage } from '@/lib/server/db';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/types';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ resource: string }> };
type Body = Record<string, unknown>;

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const bool = (v: unknown, d = true) => (typeof v === 'boolean' ? v : d);
const nullable = (v: unknown) => str(v) || null;

function pickCategory(b: Body) {
  const name = str(b.name);
  if (!name) throw new Error('اسم القسم مطلوب');
  return { name, image: nullable(b.image), order: Math.floor(Number(b.order) || 0), is_active: bool(b.is_active) };
}

function pickProduct(b: Body) {
  const name = str(b.name);
  const price = Number(b.price);
  if (!name) throw new Error('اسم المنتج مطلوب');
  if (!Number.isFinite(price) || price < 0) throw new Error('السعر غير صالح');
  return { name, price, category_id: nullable(b.category_id), image: nullable(b.image), description: nullable(b.description), is_available: bool(b.is_available) };
}

const TABLES = { categories: pickCategory, products: pickProduct } as const;

function fail(e: unknown, status = 400) {
  return Response.json({ error: errorMessage(e) }, { status });
}

/** Create a category or product */
export async function POST(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { resource } = await params;
  const pick = TABLES[resource as keyof typeof TABLES];
  if (!pick) return fail('مورد غير معروف', 404);
  try {
    const { data, error } = await db().from(resource).insert(pick(await req.json()) as Record<string, unknown>).select('*').single();
    if (error) throw error;
    return Response.json(data);
  } catch (e) { return fail(e); }
}

/** Update a category, product, or order (by id) */
export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { resource } = await params;
  try {
    const body: Body = await req.json();
    const id = str(body.id);
    if (!id) throw new Error('المعرف مطلوب');
    let values: Body;
    if (resource === 'orders') {
      values = {};
      if (body.order_status !== undefined) {
        if (!ORDER_STATUSES.includes(body.order_status as never)) throw new Error('حالة الطلب غير صالحة');
        values.order_status = body.order_status;
      }
      if (body.payment_status !== undefined) {
        if (!PAYMENT_STATUSES.includes(body.payment_status as never)) throw new Error('حالة الدفع غير صالحة');
        values.payment_status = body.payment_status;
      }
      if (!Object.keys(values).length) throw new Error('لا توجد تغييرات');
    } else {
      const pick = TABLES[resource as keyof typeof TABLES];
      if (!pick) return fail('مورد غير معروف', 404);
      values = pick(body);
    }
    const { data, error } = await db().from(resource).update(values).eq('id', id).select('*').single();
    if (error) throw error;
    return Response.json(data);
  } catch (e) { return fail(e); }
}

/** Delete a category or product: /api/admin/products?id=... */
export async function DELETE(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { resource } = await params;
  if (!(resource in TABLES) && resource !== 'orders') return fail('مورد غير معروف', 404);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return fail('المعرف مطلوب');
  try {
    const { error } = await db().from(resource).delete().eq('id', id);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}

/** Update store settings: PUT /api/admin/settings */
export async function PUT(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const { resource } = await params;
  if (resource !== 'settings') return fail('مورد غير معروف', 404);
  try {
    const b: Body = await req.json();
    const n = (k: string, min = -Infinity) => {
      const v = Number(b[k]);
      if (!Number.isFinite(v) || v < min) throw new Error(`قيمة غير صالحة: ${k}`);
      return v;
    };
    const values: Body = {
      id: 1,
      jawwal_pay_number: str(b.jawwal_pay_number) || '0594750442',
      delivery_radius_km: n('delivery_radius_km', 0),
      min_order: n('min_order', 0),
      store_lat: n('store_lat'),
      store_lng: n('store_lng')
    };
    const newPassword = str(b.admin_password);
    if (newPassword) {
      if (newPassword.length < 6) throw new Error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
      values.admin_password = newPassword;
    }
    const { error } = await db().from('settings').upsert(values, { onConflict: 'id' });
    if (error) {
      if (newPassword && /admin_password/.test(error.message))
        throw new Error('عمود admin_password غير موجود في جدول settings. نفّذ ملف supabase/schema.sql أولاً.');
      throw error;
    }
    if (newPassword) {
      // Keep the current admin signed in after changing the password.
      const { token, maxAge } = createSessionToken(newPassword);
      (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge });
    }
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
