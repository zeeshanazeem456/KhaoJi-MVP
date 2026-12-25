import { createServerClient, type CookieOptions } from "@supabase/ssr";

type CookieToSet = { name: string; value: string; options: CookieOptions };
import { NextResponse, type NextRequest } from "next/server";
import { safePath } from "./lib/format";

const AUTH_PAGES = /^\/(login|signup)$/;
/** Guests can look around and fill a cart. Everything else needs a login. */
const GUEST_PAGES = /^\/$|^\/customer(\/(restaurants|cart|offers|about|r\/[^/]+))?$/;

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet: CookieToSet[]) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  // Refreshes the session cookie if needed. Do not remove.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search, searchParams } = request.nextUrl;

  if (!user && !AUTH_PAGES.test(pathname) && !GUEST_PAGES.test(pathname)) {
    // Come back here after logging in
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname + search)}`, request.url));
  }
  // Customers may open "Sell on KhaoJi" or "Ride for KhaoJi" (?as=) to make a second account
  if (user && AUTH_PAGES.test(pathname) && !searchParams.has("as")) {
    return NextResponse.redirect(new URL(safePath(searchParams.get("next")), request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|manifest.webmanifest|sw.js|.*\\.(?:ico|png|jpg|jpeg|webp|svg|json)$).*)"],
};
