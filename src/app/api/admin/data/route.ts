import { isAdmin, unauthorized } from '@/lib/server/auth';
import { db, errorMessage, normalizeSettings, readSettingsRow } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  try {
    const [cats, prods, orders, settingsRow] = await Promise.all([
      db().from('categories').select('*').order('order', { ascending: true }),
      db().from('products').select('*').order('name'),
      db().from('orders').select('*').order('created_at', { ascending: false }).limit(300),
      readSettingsRow()
    ]);
    for (const r of [cats, prods, orders]) if (r.error) throw r.error;
    return Response.json({
      categories: cats.data,
      products: (prods.data || []).map(p => ({ ...p, price: Number(p.price) })),
      orders: (orders.data || []).map(o => ({ ...o, total: Number(o.total) })),
      settings: normalizeSettings(settingsRow),
      passwordFromDb: Boolean(typeof settingsRow?.admin_password === 'string' && settingsRow.admin_password.trim()),
      hasAdminPasswordColumn: Boolean(settingsRow && 'admin_password' in settingsRow)
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return Response.json({ error: errorMessage(e) }, { status: 500 });
  }
}
