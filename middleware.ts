import { NextRequest, NextResponse } from "next/server";
import {
  RESERVED_STOREFRONT_SUBDOMAINS,
  STOREFRONT_SLUG_PATTERN,
} from "@/lib/storefront-domain";

function getTenantSlug(hostname: string): string | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  const configuredDomain = process.env.STOREFRONT_ROOT_DOMAIN?.trim().toLowerCase().replace(/\.$/, "");
  const rootDomain =
    configuredDomain ||
    (process.env.NODE_ENV !== "production" && host.endsWith(".localhost") ? "localhost" : "");
  if (!rootDomain || host === rootDomain || !host.endsWith(`.${rootDomain}`)) return null;

  const subdomain = host.slice(0, -(rootDomain.length + 1));
  if (
    subdomain.includes(".") ||
    RESERVED_STOREFRONT_SUBDOMAINS.has(subdomain) ||
    !STOREFRONT_SLUG_PATTERN.test(subdomain)
  ) {
    return null;
  }
  return subdomain;
}

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const pathname = url.pathname;

  if (pathname.startsWith("/uploads/")) {
    url.pathname = `/api${pathname}`;
    return NextResponse.rewrite(url);
  }

  const isSharedPath =
    pathname.startsWith("/_next/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/images/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    /\.[a-z0-9]+$/i.test(pathname) ||
    pathname === "/order" ||
    pathname.startsWith("/order/");
  if (isSharedPath) return NextResponse.next();

  const requestHost = request.headers.get("host")?.replace(/:\d+$/, "") || request.nextUrl.hostname;
  const slug = getTenantSlug(requestHost);
  if (!slug) return NextResponse.next();

  const storePath = `/stores/${slug}`;
  if (pathname === storePath || pathname === `${storePath}/`) {
    url.pathname = "/";
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith(`${storePath}/`)) {
    url.pathname = pathname.slice(storePath.length) || "/";
    return NextResponse.redirect(url);
  }

  url.pathname = `${storePath}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: "/:path*",
};
