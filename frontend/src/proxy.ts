import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin panel: English only, no language prefix. Send signed-out visitors to the login page.
  if (pathname.startsWith("/admin")) {
    const signedIn = request.cookies.has("store_admin");
    if (!signedIn && pathname !== "/admin/login") {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  return intl(request);
}

export const config = {
  // Skip API calls, images and Next.js internals.
  matcher: ["/((?!api|seed|uploads|_next|_vercel|.*\\..*).*)"],
};
