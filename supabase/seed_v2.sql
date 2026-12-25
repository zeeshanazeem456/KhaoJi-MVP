-- =====================================================================
-- KhaoJi v2 demo data — run AFTER migrations/002 (and after seed.sql).
-- Gives demo restaurants real Islamabad locations and category tags,
-- and adds 3 more restaurants (pizza, Chinese, healthy). Safe to re-run.
-- New demo logins (password khaoji123): pizza@, chinese@, healthy@khaoji.test
-- =====================================================================

update public.restaurants set cuisine = 'Pakistani, BBQ', address = 'G-11 Markaz, Islamabad', lat = 33.6683, lng = 72.9985,
  description = 'Karahi, tikka and daal, cooked over coal' where name = 'Pindi Dhaba';
update public.restaurants set cuisine = 'Pakistani, Chai, Snacks', address = 'H-11/4, near FAST, Islamabad', lat = 33.6560, lng = 73.0170
  where name = 'Chai Adda';
update public.restaurants set cuisine = 'Pakistani, Biryani', address = 'I-8 Markaz, Islamabad', lat = 33.6676, lng = 73.0757
  where name = 'Biryani Wala';
update public.restaurants set cuisine = 'Burgers, Fast Food', address = 'F-10 Markaz, Islamabad', lat = 33.6947, lng = 73.0118
  where name = 'Crunch Burgers';
update public.restaurants set cuisine = 'Pakistani, Home food', address = 'G-10/4, Islamabad', lat = 33.6779, lng = 73.0129
  where name = 'Ammi''s Kitchen';

-- Helper: create a confirmed email/password user (skips if the email exists)
create or replace function pg_temp.make_user(p_email text, p_meta jsonb) returns uuid
language plpgsql as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where email = p_email;
  if v_id is not null then return null; end if;
  v_id := gen_random_uuid();
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_email,
          extensions.crypt('khaoji123', extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', p_meta, now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
          jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true),
          'email', now(), now(), now());
  return v_id;
end $$;

do $$
declare
  u uuid; rid uuid;
begin
  -- Slice House (pizza)
  u := pg_temp.make_user('pizza@khaoji.test', '{"full_name":"Faisal Mehmood","phone":"03009990001","role":"restaurant","restaurant_name":"Slice House","cuisine":"Pizza, Fast Food"}');
  if u is not null then
    update public.profiles set status = 'approved' where id = u;
    update public.restaurants set is_active = true, is_open = true, commission_rate = 10, est_delivery_mins = 30,
      description = 'Hand-stretched pizzas and garlic bread', address = 'Blue Area, Islamabad', lat = 33.7100, lng = 73.0600
      where owner_id = u returning id into rid;
    insert into public.menu_items (restaurant_id, category, name, description, price) values
      (rid, 'Pizza', 'Chicken Tikka Pizza (Medium)', 'Tikka chunks, onion, green chilli', 1250),
      (rid, 'Pizza', 'Fajita Pizza (Medium)', 'Peppers, onion, fajita chicken', 1250),
      (rid, 'Pizza', 'Margherita (Small)', 'Tomato, mozzarella, basil', 650),
      (rid, 'Sides', 'Garlic Bread', '4 pieces', 350),
      (rid, 'Drinks', 'Cold Drink 500ml', '', 150);
  end if;

  -- Golden Wok (Chinese)
  u := pg_temp.make_user('chinese@khaoji.test', '{"full_name":"Lee Wang","phone":"03009990002","role":"restaurant","restaurant_name":"Golden Wok","cuisine":"Chinese"}');
  if u is not null then
    update public.profiles set status = 'approved' where id = u;
    update public.restaurants set is_active = true, is_open = true, commission_rate = 8, est_delivery_mins = 35,
      description = 'Pakistani-Chinese favourites, big portions', address = 'F-7 Markaz, Islamabad', lat = 33.7206, lng = 73.0560
      where owner_id = u returning id into rid;
    insert into public.menu_items (restaurant_id, category, name, description, price) values
      (rid, 'Rice', 'Chicken Fried Rice', '', 550),
      (rid, 'Rice', 'Egg Fried Rice', '', 450),
      (rid, 'Mains', 'Chicken Manchurian', 'With gravy', 750),
      (rid, 'Mains', 'Chicken Chowmein', '', 650),
      (rid, 'Soup', 'Hot & Sour Soup', 'Serves 1', 300);
  end if;

  -- Green Bowl (healthy)
  u := pg_temp.make_user('healthy@khaoji.test', '{"full_name":"Sana Iqbal","phone":"03009990003","role":"restaurant","restaurant_name":"Green Bowl","cuisine":"Healthy, Salads"}');
  if u is not null then
    update public.profiles set status = 'approved' where id = u;
    update public.restaurants set is_active = true, is_open = true, commission_rate = 8, est_delivery_mins = 25,
      description = 'Salads, grilled chicken bowls and smoothies', address = 'E-11 Markaz, Islamabad', lat = 33.6997, lng = 72.9752
      where owner_id = u returning id into rid;
    insert into public.menu_items (restaurant_id, category, name, description, price) values
      (rid, 'Bowls', 'Grilled Chicken Bowl', 'Brown rice, veg, yoghurt dressing', 850),
      (rid, 'Bowls', 'Chickpea Power Bowl', 'Vegetarian', 650),
      (rid, 'Salads', 'Caesar Salad', 'With grilled chicken', 700),
      (rid, 'Drinks', 'Banana Date Smoothie', '', 400);
  end if;
end $$;
