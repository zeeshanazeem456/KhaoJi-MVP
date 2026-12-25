import { createServerClient, type CookieOptions } from "@supabase/ssr";

type CookieToSet = { name: string; value: string; options: CookieOptions };
import { NextResponse, type NextRequest } from "next/server";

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

  const { pathname, search } = request.nextUrl;
  const url = request.nextUrl.clone();

  if (!user && !AUTH_PAGES.test(pathname) && !GUEST_PAGES.test(pathname)) {
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`; // come back here after logging in
    return NextResponse.redirect(url);
  }
  if (user && AUTH_PAGES.test(pathname)) {
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|manifest.webmanifest|sw.js|.*\\.(?:ico|png|jpg|jpeg|webp|svg)$).*)"],
};
