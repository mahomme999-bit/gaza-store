import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS, type StoreSettings } from '@/types';

let client: SupabaseClient | null = null;

/** Server-only Supabase client. Uses the service role key so writes work regardless of RLS. */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase غير مهيأ: أضف NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY');
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

const num = (v: unknown, d: number) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));

export function normalizeSettings(row: Record<string, unknown> | null | undefined): StoreSettings {
  return {
    store_lat: num(row?.store_lat, DEFAULT_SETTINGS.store_lat),
    store_lng: num(row?.store_lng, DEFAULT_SETTINGS.store_lng),
    delivery_radius_km: num(row?.delivery_radius_km, DEFAULT_SETTINGS.delivery_radius_km),
    min_order: num(row?.min_order, DEFAULT_SETTINGS.min_order),
    jawwal_pay_number: (row?.jawwal_pay_number as string) || DEFAULT_SETTINGS.jawwal_pay_number
  };
}

/** Reads the single settings row (id = 1). Returns the raw row including private fields. */
export async function readSettingsRow(): Promise<Record<string, unknown> | null> {
  const { data, error } = await db().from('settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  return data;
}

export function errorMessage(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return String(e);
}
