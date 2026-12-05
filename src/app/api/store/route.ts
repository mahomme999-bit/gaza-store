import { db, errorMessage, normalizeSettings, readSettingsRow } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [cats, prods, settingsRow] = await Promise.all([
      db().from('categories').select('id,name,image,order,is_active').eq('is_active', true).order('order', { ascending: true }),
      db().from('products').select('id,category_id,name,price,image,description,is_available').eq('is_available', true).order('name'),
      readSettingsRow()
    ]);
    if (cats.error) throw cats.error;
    if (prods.error) throw prods.error;
    const activeIds = new Set((cats.data || []).map(c => c.id));
    const products = (prods.data || [])
      .filter(p => !p.category_id || activeIds.has(p.category_id))
      .map(p => ({ ...p, price: Number(p.price) }));
    return Response.json(
      { categories: cats.data || [], products, settings: normalizeSettings(settingsRow) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return Response.json({ error: `تعذر تحميل بيانات المتجر: ${errorMessage(e)}` }, { status: 500 });
  }
}
