# KhaoJi — MVP

Food delivery across Islamabad & Rawalpindi. One web app (PWA), four roles: **Customer, Restaurant, Rider, Admin**.

**Stack:** Next.js 15 (React + TypeScript) · Tailwind CSS · Supabase (Postgres, Auth, Realtime) · deploys to Vercel.

---

## 1. One-time setup (about 15 minutes)

### a) Install tools on your PC
- **Node.js 20 or newer** (LTS): https://nodejs.org
- **Git**: https://git-scm.com
- **VS Code** is recommended.

### b) Create the Supabase project
1. Go to https://supabase.com, sign in and click **New project**. Pick the region closest to Pakistan (e.g. Mumbai or Singapore).
2. In **SQL Editor**, run these files in this order (paste each into a new query and click **Run**):
   1. `supabase/schema.sql` (tables, security, order logic)
   2. `supabase/migrations/002_addresses_photos_reviews.sql` (street addresses, photos, ratings)
   3. `supabase/migrations/003_guests_promos_fees.sql` (guest browsing, favourites, promo codes, platform fee, minimum order, live rider location)
   4. `supabase/seed.sql` (demo accounts and restaurants)
   5. `supabase/seed_v2.sql` (Islamabad locations, 3 more restaurants)
   6. `supabase/seed_v3.sql` (food photos, popular dishes, minimum orders, a demo promo code)

   **Already set up an earlier version?** Run only the migrations and seeds you haven't run yet, in this order. The site and the database must be on the same version.
3. Go to **Authentication → Sign In / Providers → Email** and turn **off** "Confirm email" for the MVP. That way new signups can log in right away.

### c) Connect the app
1. In Supabase, go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.
2. In this folder, copy `.env.example` to a new file called `.env.local` and paste the two values in.

### d) Run it
Open a terminal in this folder:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

---

## 2. Demo accounts (password for all: `khaoji123`)

| Role | Email |
|---|---|
| Customer | customer@khaoji.test |
| Restaurant | dhaba@, chai@, biryani@, burger@, ammi@, pizza@, chinese@, healthy@ khaoji.test |
| Rider | rider1@khaoji.test, rider2@khaoji.test |
| Admin | admin@khaoji.test |

The login page has one-tap buttons that fill these in.

## 3. Demo script for the team

Open 4 browser windows (use incognito or different browsers so the logins don't clash):

1. **Rider** (`rider1`): tap **Go online**.
2. **Customer**: browse without logging in, pick *Golden Wok*, add items, apply the promo code **KHAOJI50**, then check out. Log in when asked, add a delivery address (tap **Use my location** or tap the map) and choose **Cash on Delivery**.
3. **Restaurant** (`chinese`): the order pops up with a beep. Tap **15 min**, then **Start cooking**.
4. **Rider**: the delivery appears. Tap **Take this delivery**.
5. **Restaurant**: tap **Packed, ready for pickup**.
6. **Rider**: tap **Directions** to open Google Maps, then **I've picked it up** and allow location, then **Delivered**.
7. **Customer**: the tracking screen updates live and shows the rider on the map, then asks for a star rating. The rating shows on the restaurant page.
8. **Rider → Earnings** shows base pay plus bonuses. **Restaurant → Earnings** shows the low commission. **Admin → Dashboard** shows the totals.

Also try paying with **JazzCash** or **Easypaisa**. You'll get a simulated wallet screen (test mode).

To test on a phone on the same Wi-Fi, run `npm run dev -- -H 0.0.0.0` and open `http://<your-PC-IP>:3000`. Installing to the home screen needs HTTPS, so use the Vercel deploy for that.

---

## 4. How it works

### Roles and accounts
- Signup asks what you want to do: order food, sell food, or deliver.
- Customers are approved right away. Restaurants and riders wait on the **Pending** screen until an admin approves them in **Admin → Partners**.
- To make someone an admin, run this in the Supabase SQL Editor:
  ```sql
  update profiles set role = 'admin', status = 'approved'
  where id = (select id from auth.users where email = 'someone@example.com');
  ```

### Photos
- Restaurants upload their **logo, cover photo and dish photos** from **Menu** (tap any picture). Photos are shrunk in the browser and stored in Supabase Storage (`images` bucket, created by migration 002).
- Until a restaurant uploads a cover, it gets one that fits its cuisine (`src/lib/photos.ts`). Those photos and the demo dish photos are in `public/food`. They are free for business use, from Unsplash and Pexels. `public/food/credits.json` lists where each one came from.
- Anything without a photo shows a clean placeholder.

### Addresses and maps
- Customers save addresses (Home, Hostel, Work…) with a map pin. Maps use OpenStreetMap tiles via CARTO (free, no API key).
- Riders get **Directions** buttons that open Google Maps.
- The delivery fee is one flat fee set in **Admin → Settings** (distance-based fees are a later step).
- While an order is out for delivery, the rider's phone shares its location and the customer sees it on the map. The location is deleted as soon as the order is delivered. It only updates while the rider keeps KhaoJi open.

### Guests, favourites and promo codes
- Anyone can browse restaurants and fill a cart. Logging in is only needed to check out. Guests can read menus and prices, but not commissions, owners or who wrote a review.
- Customers tap the heart to keep a restaurant under **Account → Favourite restaurants**.
- Promo codes are made in **Admin → Settings**: rupees or percent off, a smallest order, first order only, uses per customer and a last day. KhaoJi pays for the discount, so restaurants still earn on the full food price.
- The **platform fee** (Admin → Settings) is added to every order. Restaurants set their own **minimum order** and pick **Popular** dishes (the star) in **Menu**.

### Ratings
- After an order is delivered, the customer rates the food (1–5) and optionally the rider. One rating per order, enforced by the database. The restaurant's average updates automatically and can't be edited by the restaurant.

### Order flow
`placed → accepted → preparing → ready → picked_up → delivered` (or `rejected` / `cancelled`)

- Riders can grab an order once it's **preparing** or **ready**, and the first rider to accept gets it.
- Wallet orders start as `pending_payment` and only reach the restaurant after payment succeeds.
- Orders can only be changed through the database functions `place_order` and `order_action`. Those functions check who you are and whether the step is allowed, and they read prices, fees and promo codes from the database, so a user can't edit prices or skip steps from the browser.
- A wallet order that was never paid can be paid for 30 minutes, or cancelled, from its tracking page. The cart is kept until the payment goes through.
- The app sends the total the customer saw with every order. If a price, fee or promo code changed in the meantime, the database refuses the order and the customer sees the new total first.

### Security (Row Level Security)
Every table has RLS. Customers see only their own orders, restaurants see only theirs, and riders see their own deliveries plus open ones. Users can't change their own role or approval status, and restaurants can't change their own commission.

### Rider pay and bonuses
Set in **Admin → Settings**: base pay per delivery, a peak-hour bonus, and a daily-target bonus. These are calculated automatically when a delivery is marked as delivered.

### Project structure
```
supabase/schema.sql      tables, RLS, order functions, realtime
supabase/seed.sql        demo data
supabase/migrations/     002 (addresses, photos, reviews), 003 (guests, promo codes, fees, live rider)
supabase/seed_v2.sql     v2 demo data
supabase/seed_v3.sql     v3 demo data
src/app/page.tsx         home page
src/app/customer/        restaurants, restaurant page, cart, checkout, address, orders, tracking, account, offers, about
src/app/restaurant/      live orders board, menu, earnings
src/app/rider/           online toggle, deliveries, earnings
src/app/admin/           orders, partners, settings, dashboard
src/components/customer/ everything only shoppers see
src/hooks/               live orders (realtime), order actions
public/brand, public/food  logo art, banner and food photos
src/lib/                 Supabase clients, types, formatting
src/middleware.ts        which pages need a login
```

---

## 5. Deploy (free) to get a shareable link
1. Push this folder to a GitHub repo. `.env.local` is git-ignored, so keys stay private.
2. On https://vercel.com, click **Import project** and choose the repo.
3. Add the two `NEXT_PUBLIC_SUPABASE_...` variables in the Vercel settings and deploy.
4. In Supabase, go to **Authentication → URL Configuration** and set the Site URL to your Vercel URL.

---

## 6. Going live with payments (not done yet)
Wallet payments are **simulated** right now (`app_settings.payments_mode = 'sandbox'`). To make them real:
1. Get merchant accounts from JazzCash and Easypaisa, or use a gateway that supports both.
2. Write a server-side endpoint (a Supabase Edge Function or a Next.js route handler) that creates the payment, redirects to the wallet, and **verifies the signed callback**. Secret keys go only there, never in the browser.
3. Before sending the customer to the wallet, make the same checks as `sandbox_confirm_payment` in migration 003: the order is under 30 minutes old, the restaurant is open and the promo code is still valid.
4. In that callback, set the order to `status = 'placed', payment_status = 'paid'` using the service role.
5. Set `payments_mode = 'live'`, which turns off the sandbox function.

## 7. Known MVP limits
- If `seed.sql` fails on the demo accounts (Supabase can change its auth tables), sign up the accounts through the app instead, then approve them in Admin.
- No push notifications. Alerts are in-app with a beep while the page is open.
- The rider's position stops updating if they lock their phone or close KhaoJi. Tracking in the background needs a native app.
- Refunds are marked by an admin; the actual money is returned by hand.
- The "vs a 25% app" figure on the restaurant earnings page is a placeholder rate (`MARKET_RATE` in `src/app/restaurant/earnings/page.tsx`). Update it with real numbers before showing it to restaurants.
