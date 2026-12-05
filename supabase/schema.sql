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
insert into settings(id) values(1) on conflict(id) do nothing;
