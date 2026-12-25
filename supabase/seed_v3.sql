-- =====================================================================
-- KhaoJi v3 demo data — run AFTER migrations/003 (and after seed_v2.sql).
-- Food photos, popular dishes and minimum orders for the demo restaurants,
-- and one demo promo code. Safe to re-run: it never overwrites an uploaded
-- photo, a description or a "popular" star someone set.
-- =====================================================================

with demo (name, photo, about, popular) as (values
  ('Chicken Karahi (Half)',        'chicken-karahi',       '', false),
  ('Chicken Karahi (Full)',        'chicken-karahi',       '', true),
  ('Daal Mash',                    'daal-mash',            '', true),
  ('Mix Sabzi',                    'mix-sabzi',            'Seasonal vegetables in a light masala', false),
  ('Tandoori Roti',                'tandoori-roti',        'Hot from the tandoor', false),
  ('Roghni Naan',                  'roghni-naan',          'Soft, buttery, topped with sesame', true),
  ('Raita',                        'raita',                'Cool yoghurt with mint', false),
  ('Doodh Patti',                  'doodh-patti',          '', true),
  ('Kashmiri Chai',                null,                   'Pink tea with crushed nuts', false),
  ('Aloo Samosa (2 pcs)',          'aloo-samosa',          'Crispy, with chutney', true),
  ('Chicken Paratha Roll',         'chicken-paratha-roll', 'Spicy chicken wrapped in a flaky paratha', true),
  ('Anda Paratha',                 'anda-paratha',         'Masala omelette and paratha', false),
  ('Bun Kabab',                    'bun-kabab',            'Shami patty, chutney and onion', false),
  ('Chicken Biryani (Single)',     'chicken-biryani',      '', true),
  ('Chicken Biryani (Double)',     'chicken-biryani',      '', false),
  ('Sindhi Biryani',               'sindhi-biryani',       '', true),
  ('Chicken Pulao',                'chicken-pulao',        'Mild rice cooked in chicken yakhni', false),
  ('Shami Kabab',                  'shami-kabab',          'Pan-fried, one piece', false),
  ('Cold Drink 345ml',             'cold-drink',           'Chilled', false),
  ('Cold Drink 500ml',             'cold-drink',           'Chilled', false),
  ('Zinger Burger',                'zinger-burger',        '', true),
  ('Smash Beef Burger',            'smash-beef-burger',    '', true),
  ('Student Deal',                 'burger-meal',          '', true),
  ('Fries (Regular)',              'fries',                'Crispy and salted', false),
  ('Loaded Fries',                 'loaded-fries',         '', false),
  ('Aloo Gosht + 2 Roti',          'aloo-gosht',           '', true),
  ('Chicken Qorma + Rice',         'chicken-qorma',        'Slow-cooked, with steamed rice', true),
  ('Daal Chawal',                  'daal-chawal',          '', false),
  ('Kheer',                        'kheer',                'Creamy rice pudding with cardamom', false),
  ('Chicken Tikka Pizza (Medium)', 'chicken-tikka-pizza',  '', true),
  ('Fajita Pizza (Medium)',        'fajita-pizza',         '', true),
  ('Margherita (Small)',           'margherita',           '', false),
  ('Garlic Bread',                 'garlic-bread',         '', false),
  ('Chicken Fried Rice',           'chicken-fried-rice',   'Wok-tossed with egg and vegetables', true),
  ('Egg Fried Rice',               'egg-fried-rice',       'Wok-tossed with spring onion', false),
  ('Chicken Manchurian',           'chicken-manchurian',   '', true),
  ('Chicken Chowmein',             'chicken-chowmein',     'Noodles with chicken and vegetables', true),
  ('Hot & Sour Soup',              'hot-sour-soup',        '', false),
  ('Grilled Chicken Bowl',         'grilled-chicken-bowl', '', true),
  ('Chickpea Power Bowl',          'chickpea-bowl',        '', false),
  ('Caesar Salad',                 'caesar-salad',         '', true),
  ('Banana Date Smoothie',         'banana-smoothie',      'Blended with milk', false)
)
update public.menu_items m
   set image_url   = coalesce(m.image_url, '/food/' || d.photo || '.webp'),
       description = case when m.description = '' then d.about else m.description end,
       is_popular  = m.is_popular or d.popular
  from demo d, public.restaurants r
 where m.name = d.name and r.id = m.restaurant_id
   and r.name in ('Pindi Dhaba', 'Chai Adda', 'Biryani Wala', 'Crunch Burgers', 'Ammi''s Kitchen', 'Slice House', 'Golden Wok', 'Green Bowl');

update public.restaurants r set min_order = d.min_order
  from (values ('Pindi Dhaba', 500), ('Chai Adda', 200), ('Biryani Wala', 350), ('Crunch Burgers', 500),
               ('Ammi''s Kitchen', 300), ('Slice House', 600), ('Golden Wok', 500), ('Green Bowl', 500)) as d (name, min_order)
 where r.name = d.name and r.min_order = 0;

insert into public.promo_codes (code, title, kind, amount, min_order, first_order_only)
values ('KHAOJI50', 'Rs 50 off your first order', 'flat', 50, 500, true)
on conflict (code) do nothing;
