export type Category = { id: string; name: string; image: string | null; order: number; is_active: boolean };
export type Product = { id: string; category_id: string | null; name: string; price: number; image: string | null; description: string | null; is_available: boolean };
export type StoreSettings = { store_lat: number; store_lng: number; delivery_radius_km: number; min_order: number; jawwal_pay_number: string };
export type CartItem = Product & { quantity: number };
export type OrderItem = { product_id: string; name: string; price: number; quantity: number };
export type OrderStatus = 'جديد' | 'تم تأكيد الدفع' | 'قيد التحضير' | 'قيد التوصيل' | 'تم التوصيل' | 'ملغي';
export const ORDER_STATUSES: OrderStatus[] = ['جديد', 'تم تأكيد الدفع', 'قيد التحضير', 'قيد التوصيل', 'تم التوصيل', 'ملغي'];
export const PAYMENT_STATUSES = ['بانتظار تأكيد الدفع', 'تم تأكيد الدفع', 'مرفوض'] as const;
export type Order = {
  id: string; customer_name: string; phone: string; address: string | null; location_description: string;
  total: number; payment_proof_image: string | null; payment_status: string; order_status: OrderStatus | string;
  latitude: number | null; longitude: number | null; created_at: string;
  items?: OrderItem[] | null; payment_reference?: string | null;
};
export const DEFAULT_SETTINGS: StoreSettings = {
  store_lat: Number(process.env.NEXT_PUBLIC_STORE_LAT) || 31.5017,
  store_lng: Number(process.env.NEXT_PUBLIC_STORE_LNG) || 34.4668,
  delivery_radius_km: 2,
  min_order: 5,
  jawwal_pay_number: '0594750442'
};
