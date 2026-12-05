-- متجر غزة — مخطط قاعدة البيانات
-- يمكن تنفيذ هذا الملف أكثر من مرة بأمان (Supabase → SQL Editor).

create table if not exists categories (
 id uuid primary key default gen_random_uuid(), name text not null, image text,
 "order" int not null default 0, is_active boolean not null default true
);
create table if not exists products (
 id uuid primary key default gen_random_uuid(), category_id uuid references categories(id) on delete cascade,
 name text not null, price numeric(10,2) not null, image text, description text,
 is_available boolean not null default true
);
create table if not exists orders (
 id uuid primary key default gen_random_uuid(), customer_name text not null, phone text not null,
 address text, location_description text not null, total numeric(10,2) not null,
 payment_proof_image text, payment_status text not null default 'بانتظار تأكيد الدفع',
 order_status text not null default 'جديد', latitude double precision, longitude double precision,
 created_at timestamptz not null default now()
);
create table if not exists settings (
 id int primary key default 1, store_lat double precision not null default 31.5017,
 store_lng double precision not null default 34.4668, delivery_radius_km numeric(6,2) not null default 2,
 min_order numeric(10,2) not null default 5, jawwal_pay_number text not null default '0594750442'
);

-- أعمدة إضافية تستخدمها لوحة التحكم وصفحة الدفع
alter table orders add column if not exists items jsonb not null default '[]'::jsonb;
alter table orders add column if not exists payment_reference text;
-- كلمة مرور لوحة التحكم (اختيارية). إذا كانت فارغة تُستخدم NEXT_PUBLIC_ADMIN_PASSWORD ثم 123456
alter table settings add column if not exists admin_password text;

insert into settings(id) values(1) on conflict(id) do nothing;

create index if not exists products_category_idx on products(category_id);
create index if not exists orders_created_idx on orders(created_at desc);

-- الحماية: كل القراءة والكتابة تتم عبر خادم الموقع بمفتاح service_role،
-- لذلك نفعّل RLS بدون سياسات عامة حتى لا يستطيع أحد تعديل البيانات أو قراءة كلمة المرور بالمفتاح العام.
alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table settings enable row level security;

-- مخزن صور إثبات الدفع
insert into storage.buckets (id, name, public) values ('payment-proofs', 'payment-proofs', true)
on conflict (id) do nothing;
