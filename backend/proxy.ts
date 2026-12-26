import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "mm_session";

const PUBLIC_API_ROUTES = new Set([
  "/api/register",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/contact",
]);

// Individual photo GET requests are validated inside /api/profile/photo/[id] against photoVisibility & unlock status.
const PUBLIC_PHOTO_READ_PATH = /^\/api\/profile\/photo\/[^/]+$/;

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      request.nextUrl.host
    ).toLowerCase();
    const configuredAppHost = process.env.NEXT_PUBLIC_APP_URL
      ? new URL(process.env.NEXT_PUBLIC_APP_URL).host.toLowerCase()
      : null;

    return originHost === requestHost || (configuredAppHost !== null && originHost === configuredAppHost);
  } catch {
    return false;
  }
}

function attachSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export function handleProxyRequest(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (pathname.startsWith("/api/")) {
    if (request.method !== "GET" && request.method !== "HEAD" && !isSameOrigin(request)) {
      return attachSecurityHeaders(
        NextResponse.json(
          { error: "Cross-origin request rejected." },
          {
            status: 403,
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate, private",
            },
          }
        )
      );
    }

    const isPublicPhotoGet =
      (request.method === "GET" || request.method === "HEAD") &&
      PUBLIC_PHOTO_READ_PATH.test(pathname);

    if (!PUBLIC_API_ROUTES.has(pathname) && !isPublicPhotoGet && !sessionToken) {
      return attachSecurityHeaders(
        NextResponse.json(
          { error: "Authentication required. Please sign in to continue." },
          {
            status: 401,
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate, private",
            },
          }
        )
      );
    }

    return attachSecurityHeaders(NextResponse.next());
  }

  if ((pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) && !sessionToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return attachSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  return attachSecurityHeaders(NextResponse.next());
}
