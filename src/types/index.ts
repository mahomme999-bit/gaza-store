export type Category = { id: string; name: string; image: string; order: number; is_active: boolean };
export type Product = { id: string; category_id: string; name: string; price: number; image: string; description: string; is_available: boolean };
export type StoreSettings = { store_lat: number; store_lng: number; delivery_radius_km: number; min_order: number; jawwal_pay_number: string };
export type CartItem = Product & { quantity: number };
export type OrderStatus = 'جديد' | 'تم تأكيد الدفع' | 'قيد التحضير' | 'قيد التوصيل' | 'تم التوصيل' | 'ملغي';
