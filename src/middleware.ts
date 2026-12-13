import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { locales, routing, type Locale } from "./i18n/routing";
import { updateSession } from "./lib/supabase/middleware";

const intlMiddleware = createMiddleware(routing);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never locale-redirect or auth-gate SEO endpoints (belt + suspenders with matcher).
  if (
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/ads.txt"
  ) {
    return NextResponse.next();
  }

  // AdSense checks the bare domain. A 307 to /en looks like the site is down.
  // Rewrite so https://cominde.org/ returns a real page with HTTP 200.
  if (pathname === "/") {
    const preferred = request.cookies.get("NEXT_LOCALE")?.value;
    const locale = locales.includes(preferred as Locale)
      ? (preferred as Locale)
      : routing.defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}`;
    const response = NextResponse.rewrite(url);
    response.cookies.set("NEXT_LOCALE", locale, { path: "/", sameSite: "lax" });
    return response;
  }

  if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
    if (pathname.startsWith("/admin")) {
      return updateSession(request);
    }
    return NextResponse.next();
  }

  return intlMiddleware(request);
}

export const config = {
  // Explicitly skip metadata routes so Googlebot never hits i18n redirects.
  // See https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap\\.xml|robots\\.txt|ads\\.txt|.*\\..*).*)",
  ],
};
