-- =====================================================================
-- KhaoJi v2 — street addresses, photos, ratings & reviews
-- Run ONCE in Supabase → SQL Editor, after schema.sql.
-- Safe to re-run: every step checks whether it was already applied.
-- =====================================================================

-- ---------- Restaurants: location, logo, cover, rating ---------------
alter table public.restaurants
  add column if not exists logo_url     text,
  add column if not exists cover_url    text,
  add column if not exists address      text not null default '',
  add column if not exists lat          double precision,
  add column if not exists lng          double precision,
  add column if not exists rating_avg   numeric(2,1) not null default 0,
  add column if not exists rating_count int not null default 0;

-- ---------- Menu item photos -----------------------------------------
alter table public.menu_items add column if not exists image_url text;

-- ---------- Saved delivery addresses ----------------------------------
create table if not exists public.addresses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  label      text not null default 'Home',          -- Home, Hostel, Work…
  address    text not null,                          -- "House 12, Street 4, G-11/2, Islamabad"
  details    text not null default '',               -- floor, landmark, gate colour…
  lat        double precision,
  lng        double precision,
  created_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses (user_id);
alter table public.addresses enable row level security;
drop policy if exists "addresses: own" on public.addresses;
create policy "addresses: own" on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Orders: deliver to a street address -----------------------
alter table public.orders alter column drop_point_id drop not null;
alter table public.orders
  add column if not exists delivery_address text,
  add column if not exists delivery_details text not null default '',
  add column if not exists delivery_lat     double precision,
  add column if not exists delivery_lng     double precision;

-- Old orders went to campus drop points: copy that name into the address
update public.orders o
   set delivery_address = dp.name || ', ' || dp.campus,
       delivery_lat = dp.lat, delivery_lng = dp.lng
  from public.drop_points dp
 where o.drop_point_id = dp.id and o.delivery_address is null;

-- ---------- Reviews ---------------------------------------------------
create table if not exists public.reviews (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null unique references public.orders(id) on delete cascade,
  restaurant_id     uuid not null references public.restaurants(id) on delete cascade,
  customer_id       uuid not null references public.profiles(id) on delete cascade,
  rider_id          uuid references public.profiles(id),
  restaurant_rating smallint not null check (restaurant_rating between 1 and 5),
  rider_rating      smallint check (rider_rating between 1 and 5),
  comment           text not null default '' check (char_length(comment) <= 500),
  reviewer_name     text not null default '',   -- first name only, shown publicly
  created_at        timestamptz not null default now()
);
create index if not exists reviews_restaurant_idx on public.reviews (restaurant_id, created_at desc);
alter table public.reviews enable row level security;
drop policy if exists "reviews: read" on public.reviews;
create policy "reviews: read" on public.reviews for select to authenticated using (true);
-- No insert/update policy: reviews are only written by submit_review() below.

-- Restaurant owners must not edit their own rating. Internal functions set a flag to pass.
create or replace function public.guard_restaurant_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('khaoji.internal', true) = '1' then return new; end if;
  -- auth.uid() is null when run from the SQL editor / service role (trusted)
  if auth.uid() is not null and not public.is_admin() then
    if new.commission_rate is distinct from old.commission_rate
       or new.is_active is distinct from old.is_active
       or new.owner_id is distinct from old.owner_id
       or new.rating_avg is distinct from old.rating_avg
       or new.rating_count is distinct from old.rating_count then
      raise exception 'Only admins can change commission, approval, owner or ratings';
    end if;
  end if;
  return new;
end $$;

create or replace function public.submit_review(
  p_order_id uuid, p_restaurant_rating int, p_rider_rating int default null, p_comment text default ''
) returns void
language plpgsql security definer set search_path = public as $$
declare
  o orders%rowtype;
  v_name text;
begin
  select * into o from orders where id = p_order_id;
  if not found or o.customer_id is distinct from auth.uid() then raise exception 'Order not found'; end if;
  if o.status <> 'delivered' then raise exception 'You can rate an order after it is delivered'; end if;
  if exists (select 1 from reviews where order_id = p_order_id) then raise exception 'You already rated this order'; end if;
  if p_restaurant_rating not between 1 and 5 then raise exception 'Pick 1 to 5 stars'; end if;
  if p_rider_rating is not null and p_rider_rating not between 1 and 5 then raise exception 'Pick 1 to 5 stars for the rider'; end if;

  select split_part(trim(full_name), ' ', 1) into v_name from profiles where id = auth.uid();

  insert into reviews (order_id, restaurant_id, customer_id, rider_id, restaurant_rating, rider_rating, comment, reviewer_name)
  values (o.id, o.restaurant_id, o.customer_id, o.rider_id, p_restaurant_rating,
          case when o.rider_id is null then null else p_rider_rating end,
          left(coalesce(trim(p_comment), ''), 500), coalesce(v_name, ''));

  perform set_config('khaoji.internal', '1', true);
  update restaurants r set
    rating_count = s.cnt,
    rating_avg   = round(s.avg, 1)
  from (select count(*) cnt, avg(restaurant_rating)::numeric avg from reviews where restaurant_id = o.restaurant_id) s
  where r.id = o.restaurant_id;
  perform set_config('khaoji.internal', '', true);
end $$;
revoke execute on function public.submit_review(uuid, int, int, text) from public, anon;
grant execute on function public.submit_review(uuid, int, int, text) to authenticated;

-- ---------- place_order v2: street address instead of drop point ------
-- p_address: {"address": "...", "details": "...", "lat": 33.6, "lng": 73.0}
drop function if exists public.place_order(uuid, uuid, jsonb, payment_method, text);
create or replace function public.place_order(
  p_restaurant_id uuid, p_address jsonb, p_items jsonb,
  p_payment_method payment_method default 'cod', p_note text default ''
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_rest restaurants%rowtype;
  v_fee int;
  v_subtotal int := 0;
  v_order_id uuid;
  v_item jsonb;
  v_menu menu_items%rowtype;
  v_qty int;
  v_addr text := trim(coalesce(p_address->>'address', ''));
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  if public.my_role() is distinct from 'customer' then raise exception 'Only customers can place orders'; end if;

  select * into v_rest from restaurants where id = p_restaurant_id;
  if not found or not v_rest.is_active then raise exception 'Restaurant not found'; end if;
  if not v_rest.is_open then raise exception 'Restaurant is closed right now'; end if;

  if char_length(v_addr) < 8 then raise exception 'Add a full delivery address (house, street, sector)'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Cart is empty'; end if;

  select delivery_fee into v_fee from app_settings where id = 1;

  insert into orders (customer_id, restaurant_id, status, subtotal, delivery_fee, total, commission_rate,
                      commission_amount, payment_method, payment_status, note,
                      delivery_address, delivery_details, delivery_lat, delivery_lng)
  values (auth.uid(), p_restaurant_id,
          case when p_payment_method = 'cod' then 'placed'::order_status else 'pending_payment'::order_status end,
          0, v_fee, 0, v_rest.commission_rate, 0, p_payment_method, 'pending', left(coalesce(p_note, ''), 300),
          left(v_addr, 300), left(coalesce(trim(p_address->>'details'), ''), 200),
          nullif(p_address->>'lat', '')::double precision, nullif(p_address->>'lng', '')::double precision)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 50 then raise exception 'Invalid quantity'; end if;
    select * into v_menu from menu_items
      where id = (v_item->>'menu_item_id')::uuid and restaurant_id = p_restaurant_id;
    if not found then raise exception 'Item not found in this restaurant'; end if;
    if not v_menu.is_available then raise exception '% is sold out', v_menu.name; end if;
    insert into order_items (order_id, menu_item_id, name, price, qty)
      values (v_order_id, v_menu.id, v_menu.name, v_menu.price, v_qty);
    v_subtotal := v_subtotal + v_menu.price * v_qty;
  end loop;

  update orders set
    subtotal = v_subtotal,
    total = v_subtotal + v_fee,
    commission_amount = round(v_subtotal * v_rest.commission_rate / 100.0)
  where id = v_order_id;

  return v_order_id;
end $$;
revoke execute on function public.place_order(uuid, jsonb, jsonb, payment_method, text) from public, anon;
grant execute on function public.place_order(uuid, jsonb, jsonb, payment_method, text) to authenticated;

-- ---------- Photo storage (Supabase Storage) --------------------------
-- Public bucket "images". Restaurants upload into a folder named after their restaurant id.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update set public = true;

    execute 'drop policy if exists "images: public read" on storage.objects';
    execute 'drop policy if exists "images: owner insert" on storage.objects';
    execute 'drop policy if exists "images: owner update" on storage.objects';
    execute 'drop policy if exists "images: owner delete" on storage.objects';
    execute $p$create policy "images: public read" on storage.objects for select using (bucket_id = 'images')$p$;
    execute $p$create policy "images: owner insert" on storage.objects for insert to authenticated
      with check (bucket_id = 'images' and ((storage.foldername(name))[1] = public.my_restaurant_id()::text or public.is_admin()))$p$;
    execute $p$create policy "images: owner update" on storage.objects for update to authenticated
      using (bucket_id = 'images' and ((storage.foldername(name))[1] = public.my_restaurant_id()::text or public.is_admin()))$p$;
    execute $p$create policy "images: owner delete" on storage.objects for delete to authenticated
      using (bucket_id = 'images' and ((storage.foldername(name))[1] = public.my_restaurant_id()::text or public.is_admin()))$p$;
  end if;
end $$;
