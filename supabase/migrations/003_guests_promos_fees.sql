-- =====================================================================
-- KhaoJi v3 — guest browsing, favourites, promo codes, platform fee,
-- minimum order, popular dishes, rider ratings and the rider's live location
-- Run ONCE in Supabase → SQL Editor, after migrations/002.
-- Safe to re-run: every step checks whether it was already applied.
-- =====================================================================

-- ---------- Fees and minimum order ------------------------------------
alter table public.app_settings
  add column if not exists platform_fee  int  not null default 20 check (platform_fee >= 0),
  add column if not exists support_phone text not null default '';   -- shown under "Help" when set

alter table public.restaurants
  add column if not exists min_order int not null default 0 check (min_order >= 0);

-- Dishes the restaurant wants at the top of its menu, under "Popular"
alter table public.menu_items
  add column if not exists is_popular boolean not null default false;

alter table public.orders
  add column if not exists platform_fee  int not null default 0,
  add column if not exists discount      int not null default 0,
  add column if not exists promo_code    text,
  -- Where the rider is while the order is out for delivery (cleared afterwards)
  add column if not exists rider_lat     double precision,
  add column if not exists rider_lng     double precision,
  add column if not exists rider_seen_at timestamptz;

-- ---------- Favourites -------------------------------------------------
create table if not exists public.favourites (
  user_id       uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);
alter table public.favourites enable row level security;
drop policy if exists "favourites: own" on public.favourites;
create policy "favourites: own" on public.favourites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Promo codes ------------------------------------------------
-- KhaoJi pays for the discount: restaurants still earn on the full subtotal.
create table if not exists public.promo_codes (
  code             text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  title            text not null,                      -- "Rs 50 off your first order"
  kind             text not null check (kind in ('flat', 'percent')),
  amount           int  not null check (amount > 0),   -- rupees, or percent
  max_discount     int  check (max_discount > 0),      -- cap for percent codes
  min_order        int  not null default 0 check (min_order >= 0),
  first_order_only boolean not null default false,
  per_customer     int  not null default 1 check (per_customer > 0),
  ends_at          timestamptz,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  check (kind = 'flat' or amount <= 100)
);
alter table public.promo_codes enable row level security;
drop policy if exists "promos: read live" on public.promo_codes;
create policy "promos: read live" on public.promo_codes for select to anon, authenticated
  using (is_active and (ends_at is null or ends_at > now()));
drop policy if exists "promos: admin" on public.promo_codes;
create policy "promos: admin" on public.promo_codes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Works out the discount for the current user, or raises a message the customer can read.
create or replace function public.promo_discount(p_code text, p_subtotal int) returns int
language plpgsql stable security definer set search_path = public as $$
declare
  p promo_codes%rowtype;
  v_off int;
begin
  select * into p from promo_codes
   where code = upper(trim(coalesce(p_code, ''))) and is_active and (ends_at is null or ends_at > now());
  if not found then raise exception 'That promo code isn''t valid'; end if;
  if p_subtotal < p.min_order then raise exception 'Add items worth Rs % to use %', p.min_order, p.code; end if;

  -- Orders that never went through don't count as used
  if auth.uid() is not null then
    if p.first_order_only and exists (
      select 1 from orders where customer_id = auth.uid() and status not in ('pending_payment', 'cancelled', 'rejected')
    ) then raise exception '% is for first orders only', p.code; end if;
    if (select count(*) from orders
         where customer_id = auth.uid() and promo_code = p.code
           and status not in ('pending_payment', 'cancelled', 'rejected')) >= p.per_customer then
      raise exception 'You already used %', p.code;
    end if;
  end if;

  v_off := case when p.kind = 'flat' then p.amount else round(p_subtotal * p.amount / 100.0) end;
  return least(v_off, coalesce(p.max_discount, v_off), p_subtotal);
end $$;
revoke execute on function public.promo_discount(text, int) from public;
grant execute on function public.promo_discount(text, int) to anon, authenticated;

-- ---------- place_order v3: platform fee, minimum order, promo code ----
-- p_total_seen is the total on the customer's screen: they are never charged a different one.
drop function if exists public.place_order(uuid, jsonb, jsonb, payment_method, text);
create or replace function public.place_order(
  p_restaurant_id uuid, p_address jsonb, p_items jsonb,
  p_payment_method payment_method default 'cod', p_note text default '', p_promo_code text default null,
  p_total_seen int default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_rest restaurants%rowtype;
  v_set app_settings%rowtype;
  v_subtotal int := 0;
  v_discount int := 0;
  v_total int;
  v_code text := nullif(upper(trim(coalesce(p_promo_code, ''))), '');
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

  select * into v_set from app_settings where id = 1;

  -- One order at a time per customer, so a promo code can't be used twice at once
  if v_code is not null then perform 1 from profiles where id = auth.uid() for update; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 50 then raise exception 'Invalid quantity'; end if;
    select * into v_menu from menu_items
      where id = (v_item->>'menu_item_id')::uuid and restaurant_id = p_restaurant_id;
    if not found then raise exception 'Item not found in this restaurant'; end if;
    if not v_menu.is_available then raise exception '% is sold out', v_menu.name; end if;
    v_subtotal := v_subtotal + v_menu.price * v_qty;
  end loop;

  if v_subtotal < v_rest.min_order then
    raise exception 'The minimum order at % is Rs %', v_rest.name, v_rest.min_order;
  end if;
  if v_code is not null then
    v_discount := public.promo_discount(v_code, v_subtotal);
    -- One promo order at a time: an earlier one that was never paid gives way to this one
    update orders set status = 'cancelled', payment_status = 'failed', updated_at = now()
     where customer_id = auth.uid() and promo_code is not null and status = 'pending_payment';
  end if;

  v_total := v_subtotal + v_set.delivery_fee + v_set.platform_fee - v_discount;
  if p_total_seen is distinct from v_total and p_total_seen is not null then
    raise exception 'The total is now Rs %. Check it, then order again', v_total;
  end if;

  insert into orders (customer_id, restaurant_id, status, subtotal, delivery_fee, platform_fee, discount, promo_code,
                      total, commission_rate, commission_amount, payment_method, payment_status, note,
                      delivery_address, delivery_details, delivery_lat, delivery_lng)
  values (auth.uid(), p_restaurant_id,
          case when p_payment_method = 'cod' then 'placed'::order_status else 'pending_payment'::order_status end,
          v_subtotal, v_set.delivery_fee, v_set.platform_fee, v_discount, v_code,
          v_total,
          v_rest.commission_rate, round(v_subtotal * v_rest.commission_rate / 100.0),
          p_payment_method, 'pending', left(coalesce(p_note, ''), 300),
          left(v_addr, 300), left(coalesce(trim(p_address->>'details'), ''), 200),
          nullif(p_address->>'lat', '')::double precision, nullif(p_address->>'lng', '')::double precision)
  returning id into v_order_id;

  insert into order_items (order_id, menu_item_id, name, price, qty)
  select v_order_id, m.id, m.name, m.price, (i->>'qty')::int
    from jsonb_array_elements(p_items) i
    join menu_items m on m.id = (i->>'menu_item_id')::uuid;

  return v_order_id;
end $$;
revoke execute on function public.place_order(uuid, jsonb, jsonb, payment_method, text, text, int) from public, anon;
grant execute on function public.place_order(uuid, jsonb, jsonb, payment_method, text, text, int) to authenticated;

-- A wallet order that was never paid can be dropped by its customer
create or replace function public.cancel_unpaid_order(p_order_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update orders set status = 'cancelled', payment_status = 'failed', updated_at = now()
   where id = p_order_id and customer_id = auth.uid() and status = 'pending_payment';
  if not found then raise exception 'This order can''t be cancelled here'; end if;
end $$;
revoke execute on function public.cancel_unpaid_order(uuid) from public, anon;
grant execute on function public.cancel_unpaid_order(uuid) to authenticated;

-- SANDBOX ONLY (see schema.sql). Now also refuses a late payment: the kitchen may have closed,
-- prices may have changed, or the promo code may have been used on another order.
-- With a real gateway, make these checks before sending the customer to pay.
create or replace function public.sandbox_confirm_payment(p_order_id uuid, p_success boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_order orders%rowtype;
begin
  if (select payments_mode from app_settings where id = 1) <> 'sandbox' then
    raise exception 'Sandbox payments are disabled';
  end if;
  perform 1 from profiles where id = auth.uid() for update;  -- one at a time, like place_order
  select * into v_order from orders where id = p_order_id for update;
  if not found or v_order.customer_id is distinct from auth.uid() then raise exception 'Order not found'; end if;
  if v_order.status <> 'pending_payment' then raise exception 'Order is not waiting for payment'; end if;

  if p_success then
    if v_order.created_at < now() - interval '30 minutes' then
      raise exception 'This order wasn''t paid within 30 minutes. Please order again';
    end if;
    if not exists (select 1 from restaurants where id = v_order.restaurant_id and is_active and is_open) then
      raise exception 'Restaurant is closed right now';
    end if;
    if v_order.promo_code is not null then perform public.promo_discount(v_order.promo_code, v_order.subtotal); end if;
    update orders set status = 'placed', payment_status = 'paid', updated_at = now() where id = p_order_id;
  else
    update orders set status = 'cancelled', payment_status = 'failed', updated_at = now() where id = p_order_id;
  end if;
end $$;

-- ---------- Rider ratings ----------------------------------------------
alter table public.profiles
  add column if not exists rating_avg   numeric(2,1) not null default 0,
  add column if not exists rating_count int not null default 0;

-- Nobody edits their own role, status or rating. Internal functions set a flag to pass.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('khaoji.internal', true) = '1' then return new; end if;
  -- auth.uid() is null when run from the SQL editor / service role (trusted)
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role or new.status is distinct from old.status
       or new.rating_avg is distinct from old.rating_avg or new.rating_count is distinct from old.rating_count then
      raise exception 'Only admins can change role, status or ratings';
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
  if p_restaurant_rating is null or p_restaurant_rating not between 1 and 5 then raise exception 'Pick 1 to 5 stars'; end if;
  if p_rider_rating is not null and p_rider_rating not between 1 and 5 then raise exception 'Pick 1 to 5 stars for the rider'; end if;

  select split_part(trim(full_name), ' ', 1) into v_name from profiles where id = auth.uid();

  insert into reviews (order_id, restaurant_id, customer_id, rider_id, restaurant_rating, rider_rating, comment, reviewer_name)
  values (o.id, o.restaurant_id, o.customer_id, o.rider_id, p_restaurant_rating,
          case when o.rider_id is null then null else p_rider_rating end,
          left(coalesce(trim(p_comment), ''), 500), coalesce(v_name, ''));

  perform set_config('khaoji.internal', '1', true);
  update restaurants r set rating_count = s.cnt, rating_avg = round(s.avg, 1)
    from (select count(*) cnt, avg(restaurant_rating)::numeric avg from reviews where restaurant_id = o.restaurant_id) s
   where r.id = o.restaurant_id;
  update profiles p set rating_count = s.cnt, rating_avg = round(s.avg, 1)
    from (select count(rider_rating) cnt, coalesce(avg(rider_rating), 0)::numeric avg from reviews where rider_id = o.rider_id) s
   where p.id = o.rider_id;
  perform set_config('khaoji.internal', '', true);
end $$;

-- ---------- Rider's live location --------------------------------------
-- The rider's phone calls this every few seconds while an order is out for delivery.
create or replace function public.rider_ping(p_order_id uuid, p_lat double precision, p_lng double precision) returns void
language sql security definer set search_path = public as $$
  update orders set rider_lat = p_lat, rider_lng = p_lng, rider_seen_at = now()
   where id = p_order_id and rider_id = auth.uid() and status = 'picked_up'
     and p_lat between -90 and 90 and p_lng between -180 and 180
$$;
revoke execute on function public.rider_ping(uuid, double precision, double precision) from public, anon;
grant execute on function public.rider_ping(uuid, double precision, double precision) to authenticated;

-- Forget the location as soon as the delivery ends
create or replace function public.clear_rider_location() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status <> 'picked_up' then
    new.rider_lat := null; new.rider_lng := null; new.rider_seen_at := null;
  end if;
  return new;
end $$;
drop trigger if exists orders_clear_rider_location on public.orders;
create trigger orders_clear_rider_location before update of status on public.orders
  for each row execute function public.clear_rider_location();

-- ---------- Guests can browse before they log in -----------------------
-- Column by column: guests never see who owns a restaurant, its commission,
-- which customer wrote a review, or any rider pay setting.
revoke all on public.restaurants, public.menu_items, public.reviews, public.app_settings, public.promo_codes from anon;
grant select (id, name, description, cuisine, is_active, is_open, est_delivery_mins, min_order, logo_url, cover_url,
              address, lat, lng, rating_avg, rating_count) on public.restaurants to anon;
grant select (id, restaurant_id, name, description, category, price, is_available, is_popular, image_url) on public.menu_items to anon;
grant select (id, restaurant_id, restaurant_rating, comment, reviewer_name, created_at) on public.reviews to anon;
grant select (id, delivery_fee, platform_fee, support_phone) on public.app_settings to anon;
grant select on public.promo_codes to anon;

drop policy if exists "restaurants: guests read" on public.restaurants;
create policy "restaurants: guests read" on public.restaurants for select to anon using (is_active);
drop policy if exists "menu: guests read" on public.menu_items;
create policy "menu: guests read" on public.menu_items for select to anon
  using (exists (select 1 from public.restaurants r where r.id = menu_items.restaurant_id and r.is_active));
drop policy if exists "reviews: guests read" on public.reviews;
create policy "reviews: guests read" on public.reviews for select to anon using (true);
drop policy if exists "settings: guests read" on public.app_settings;
create policy "settings: guests read" on public.app_settings for select to anon using (true);
