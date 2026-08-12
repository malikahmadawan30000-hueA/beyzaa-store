-- ============================================================
-- BEYZAA — Supabase schema
-- Run this once in Supabase → SQL Editor → New query → Run
-- ============================================================

create extension if not exists "pgcrypto";

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  icon text default '📦',
  price numeric not null default 0,
  stock int not null default 0,
  description text default '',
  tag text default '',
  created_at timestamptz default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null,
  items jsonb not null,
  total numeric not null default 0,
  customer_name text not null,
  customer_phone text not null,
  customer_address text not null,
  status text default 'Placed',
  created_at timestamptz default now()
);

-- Row Level Security: this store uses a simple front-end PIN for the
-- owner desk (not real auth), so we allow the public "anon" key to
-- read/write. If you later add Supabase Auth for the admin panel,
-- tighten these policies to require an authenticated role for
-- insert/update/delete on products and select on orders.

alter table products enable row level security;
alter table orders enable row level security;

create policy "Public can read products" on products
  for select using (true);
create policy "Public can insert products" on products
  for insert with check (true);
create policy "Public can update products" on products
  for update using (true);
create policy "Public can delete products" on products
  for delete using (true);

create policy "Public can insert orders" on orders
  for insert with check (true);
create policy "Public can read orders" on orders
  for select using (true);

-- ============================================================
-- Seed data — 28 starter products across 6 categories
-- ============================================================
insert into products (name, category, icon, price, stock, description, tag) values
('Ceramic Table Lamp','Home & Living','💡',4200,14,'Warm-glow ceramic base lamp with a linen shade.',''),
('Woven Storage Basket','Home & Living','🧺',1800,22,'Hand-woven seagrass basket for tidy corners.',''),
('Linen Throw Blanket','Home & Living','🛏️',3200,17,'Pre-washed linen throw, softens with every wash.','New'),
('Scented Soy Candle','Home & Living','🕯️',950,40,'Cedar & amber, 40-hour burn time.',''),
('Walnut Wall Clock','Home & Living','🕰️',3600,9,'Silent-sweep movement, solid walnut frame.',''),
('Cast Iron Skillet','Kitchen & Dining','🍳',2900,16,'Pre-seasoned 10-inch skillet, stove to oven.','Sale'),
('Pour-Over Coffee Set','Kitchen & Dining','☕',2400,12,'Glass carafe with reusable steel filter.',''),
('Bamboo Cutting Board','Kitchen & Dining','🪵',1500,25,'Reversible board with juice groove.',''),
('Stoneware Mug Set (4)','Kitchen & Dining','🍵',2100,20,'Speckled glaze, dishwasher safe.',''),
('Enamel Dutch Oven','Kitchen & Dining','🍲',7800,6,'5-quart enamelled cast iron, three colours.','Sale'),
('Wireless Earbuds','Tech & Gadgets','🎧',6500,18,'28-hour case battery, active noise cancelling.','New'),
('Bluetooth Speaker','Tech & Gadgets','🔊',4800,15,'Splash-resistant, 12-hour playtime.',''),
('USB-C Fast Charger','Tech & Gadgets','🔌',1600,35,'30W GaN charger, half the size of stock.',''),
('Mechanical Keyboard','Tech & Gadgets','⌨️',8900,10,'Hot-swappable switches, warm backlight.',''),
('Phone Tripod Stand','Tech & Gadgets','📱',1200,28,'Adjustable, remote shutter included.',''),
('Insulated Water Bottle','Outdoor & Garden','🧴',1400,30,'Keeps cold 24h, hot 12h, 750ml.',''),
('Folding Camp Chair','Outdoor & Garden','🪑',3100,13,'Packs into its own carry bag.',''),
('Garden Trowel Set','Outdoor & Garden','🌱',1100,24,'Three-piece stainless hand tools.',''),
('Solar Path Lights (4)','Outdoor & Garden','🔆',2300,19,'Auto on at dusk, no wiring needed.','New'),
('Cotton Rope Hammock','Outdoor & Garden','🪢',4600,8,'Two-person, holds up to 200kg.',''),
('Shea Body Butter','Beauty & Care','🧴',1300,26,'Whipped shea, unscented, 200g jar.',''),
('Bamboo Toothbrush Set','Beauty & Care','🪥',650,42,'Set of 4, biodegradable handles.',''),
('Facial Cleansing Oil','Beauty & Care','🧖',1900,17,'Rosehip & jojoba, removes SPF and makeup.','Sale'),
('Lavender Bath Salts','Beauty & Care','🛁',850,31,'Epsom salt soak, 500g resealable bag.',''),
('Wooden Building Blocks','Kids & Play','🧱',2200,21,'60-piece beechwood set, non-toxic finish.',''),
('Plush Elephant Toy','Kids & Play','🧸',1250,27,'Soft grey plush, machine washable.',''),
('World Map Puzzle','Kids & Play','🧩',1600,23,'100-piece floor puzzle for ages 5+.',''),
('Watercolor Paint Set','Kids & Play','🎨',1350,29,'24 colours with brush and mixing tray.','New');
