import { db, errorMessage, normalizeSettings, readSettingsRow } from '@/lib/server/db';
import { haversineKm } from '@/lib/distance';
import type { OrderItem } from '@/types';

export const dynamic = 'force-dynamic';

const BUCKET = 'payment-proofs';
const MAX_PROOF_BYTES = 5 * 1024 * 1024;

async function uploadProof(file: File): Promise<string | null> {
  if (!file.size || file.size > MAX_PROOF_BYTES || !file.type.startsWith('image/')) return null;
  const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'jpg';
  const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  const body = Buffer.from(await file.arrayBuffer());
  let up = await db().storage.from(BUCKET).upload(path, body, { contentType: file.type });
  if (up.error && /not found/i.test(up.error.message)) {
    await db().storage.createBucket(BUCKET, { public: true });
    up = await db().storage.from(BUCKET).upload(path, body, { contentType: file.type });
  }
  if (up.error) return null;
  return db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const s = (k: string) => String(form.get(k) ?? '').trim();
    const name = s('name'), phone = s('phone'), address = s('address'), description = s('description'), reference = s('reference');
    const lat = s('lat') ? Number(s('lat')) : null;
    const lng = s('lng') ? Number(s('lng')) : null;
    let requested: { id: string; quantity: number }[] = [];
    try { requested = JSON.parse(s('items') || '[]'); } catch { /* invalid */ }

    if (!name || !phone) return Response.json({ error: 'يرجى إدخال الاسم ورقم الجوال' }, { status: 400 });
    if (!description) return Response.json({ error: 'يرجى كتابة وصف دقيق لمكان التسليم' }, { status: 400 });
    requested = requested.filter(i => i && typeof i.id === 'string' && Number(i.quantity) > 0);
    if (!requested.length) return Response.json({ error: 'السلة فارغة' }, { status: 400 });

    // Prices always come from the database, never from the browser.
    const { data: products, error } = await db().from('products').select('id,name,price,is_available').in('id', requested.map(i => i.id));
    if (error) throw error;
    const items: OrderItem[] = [];
    for (const r of requested) {
      const p = products?.find(x => x.id === r.id);
      if (!p || !p.is_available) return Response.json({ error: 'بعض المنتجات في السلة لم تعد متوفرة، يرجى تحديث السلة' }, { status: 409 });
      items.push({ product_id: p.id, name: p.name, price: Number(p.price), quantity: Math.min(99, Math.floor(Number(r.quantity))) });
    }
    const total = Math.round(items.reduce((n, i) => n + i.price * i.quantity, 0) * 100) / 100;

    const settings = normalizeSettings(await readSettingsRow());
    if (total < settings.min_order) return Response.json({ error: `أقل طلب ${settings.min_order} شيكل` }, { status: 400 });
    if (lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)) {
      if (haversineKm(lat, lng, settings.store_lat, settings.store_lng) > settings.delivery_radius_km)
        return Response.json({ error: `عذراً، التوصيل حالياً فقط ضمن ${settings.delivery_radius_km} كيلومتر من المتجر` }, { status: 400 });
    }

    const proof = form.get('proof');
    const proofUrl = proof instanceof File && proof.size ? await uploadProof(proof) : null;

    const base = {
      customer_name: name, phone, address: address || null, location_description: description, total,
      payment_proof_image: proofUrl, payment_status: 'بانتظار تأكيد الدفع', order_status: 'جديد',
      latitude: Number.isFinite(lat) ? lat : null, longitude: Number.isFinite(lng) ? lng : null
    };
    let res = await db().from('orders').insert({ ...base, items, payment_reference: reference || null }).select('id').single();
    if (res.error && (res.error.code === 'PGRST204' || /column/i.test(res.error.message))) {
      // Older schema without items/payment_reference columns: keep the order, embed details in the description.
      const summary = items.map(i => `${i.name} × ${i.quantity}`).join('، ');
      res = await db().from('orders').insert({
        ...base,
        location_description: `${description}\n— المنتجات: ${summary}${reference ? `\n— رقم العملية: ${reference}` : ''}`
      }).select('id').single();
    }
    if (res.error) throw res.error;
    return Response.json({ id: res.data.id, total });
  } catch (e) {
    return Response.json({ error: `تعذر إرسال الطلب: ${errorMessage(e)}` }, { status: 500 });
  }
}
