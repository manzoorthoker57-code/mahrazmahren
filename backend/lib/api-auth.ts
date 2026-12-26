import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, type SessionPayload } from "@backend/lib/auth";
import { rateLimit } from "@backend/lib/rate-limit";

export type UserRole = "USER" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN";

export const ADMIN_ROLES: readonly UserRole[] = ["MODERATOR", "ADMIN", "SUPER_ADMIN"];

const MAX_JSON_BODY_BYTES = 16384;
const IPV4_OR_IPV6_REGEX = /^[0-9a-fA-F:.]{3,45}$/;

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0, private",
  Pragma: "no-cache",
  Expires: "0",
  "X-Content-Type-Options": "nosniff",
} as const;

export function jsonError(message: string, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(
    { error: message },
    { status, headers: { ...NO_STORE_HEADERS, ...extraHeaders } }
  );
}

export function jsonSuccess<T extends Record<string, unknown>>(
  payload: T,
  status = 200,
  extraHeaders?: Record<string, string>
) {
  return NextResponse.json(payload, {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders },
  });
}

export function extractClientIp(req: Request): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && IPV4_OR_IPV6_REGEX.test(realIp)) {
    return realIp;
  }

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstHop = forwarded.split(",")[0]?.trim();
    if (firstHop && IPV4_OR_IPV6_REGEX.test(firstHop)) {
      return firstHop;
    }
  }

  return "unknown";
}

export function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      req.headers.get("x-forwarded-host") ||
      req.headers.get("host") ||
      new URL(req.url).host
    ).toLowerCase();
    const configuredAppHost = process.env.NEXT_PUBLIC_APP_URL
      ? new URL(process.env.NEXT_PUBLIC_APP_URL).host.toLowerCase()
      : null;

    return originHost === requestHost || (configuredAppHost !== null && originHost === configuredAppHost);
  } catch {
    return false;
  }
}

export async function parseSafeJsonObject(
  req: Request,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  const contentType = req.headers.get("content-type")?.toLowerCase() || "";
  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      response: jsonError("Content-Type must be application/json.", 415),
    };
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return {
      ok: false,
      response: jsonError("Unable to read request body.", 400),
    };
  }

  if (!rawBody || Buffer.byteLength(rawBody, "utf8") > maxBytes) {
    return {
      ok: false,
      response: jsonError("Request payload is empty or exceeds size limit.", 413),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return {
      ok: false,
      response: jsonError("Malformed JSON payload.", 400),
    };
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    Array.isArray(parsed) ||
    Object.prototype.hasOwnProperty.call(parsed, "__proto__") ||
    Object.prototype.hasOwnProperty.call(parsed, "constructor") ||
    Object.prototype.hasOwnProperty.call(parsed, "prototype")
  ) {
    return {
      ok: false,
      response: jsonError("Invalid JSON object.", 400),
    };
  }

  return { ok: true, data: parsed as Record<string, unknown> };
}

function withNoStoreHeaders(response: Response): Response {
  response.headers.set("Cache-Control", NO_STORE_HEADERS["Cache-Control"]);
  response.headers.set("Pragma", NO_STORE_HEADERS.Pragma);
  response.headers.set("Expires", NO_STORE_HEADERS.Expires);
  response.headers.set("X-Content-Type-Options", NO_STORE_HEADERS["X-Content-Type-Options"]);
  return response;
}

export interface ApiRateLimitOption {
  prefix: string;
  maxRequests: number;
  windowMs: number;
  errorMessage?: string;
}

export interface ApiAuthOptions {
  roles?: readonly UserRole[];
  rateLimit?: ApiRateLimitOption;
  unauthorizedMessage?: string;
}

export interface AuthenticatedApiContext {
  session: SessionPayload;
  ip: string;
}

export interface PublicApiContext {
  ip: string;
}

function handleApiException(error: unknown, fallbackMessage: string): NextResponse {
  if (error instanceof z.ZodError) {
    return jsonError(error.issues[0]?.message || "Invalid input.", 400);
  }
  console.error("API Error:", error instanceof Error ? error.message : "Unknown error");
  return jsonError(fallbackMessage, 500);
}

/**
 * Server-side authorization interceptor for protected Route Handlers.
 * Enforces same-origin CSRF checks, session authentication, RBAC roles,
 * optional rate limiting, uniform Zod/error responses, and no-store headers.
 */
export function withApiAuth<TContext = unknown>(
  handler: (req: Request, context: TContext, auth: AuthenticatedApiContext) => Promise<Response>,
  options?: ApiAuthOptions
) {
  return async (req: Request, context: TContext): Promise<Response> => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD" && !isSameOriginRequest(req)) {
        return jsonError("Cross-origin request rejected.", 403);
      }

      const ip = extractClientIp(req);
      if (options?.rateLimit) {
        const limiter = rateLimit(
          `${options.rateLimit.prefix}_${ip}`,
          options.rateLimit.maxRequests,
          options.rateLimit.windowMs
        );
        if (!limiter.success) {
          const retrySeconds = Math.max(1, Math.ceil(options.rateLimit.windowMs / 1000));
          return jsonError(
            options.rateLimit.errorMessage || "Too many requests. Please wait before trying again.",
            429,
            { "Retry-After": String(retrySeconds) }
          );
        }
      }

      const session = await getSession();
      if (!session) {
        return jsonError(
          options?.unauthorizedMessage || "Unauthorized. Please sign in to continue.",
          401
        );
      }

      if (options?.roles && !options.roles.includes(session.role as UserRole)) {
        return jsonError("Forbidden. You do not have permission to perform this action.", 403);
      }

      const response = await handler(req, context, { session, ip });
      return withNoStoreHeaders(response);
    } catch (error: unknown) {
      return handleApiException(error, "An unexpected server error occurred.");
    }
  };
}

/**
 * Server-side request interceptor for intentionally public Route Handlers
 * (e.g., login, forgot-password, reset-password, contact).
 */
export function withPublicApi<TContext = unknown>(
  handler: (req: Request, context: TContext, pub: PublicApiContext) => Promise<Response>,
  options?: { rateLimit?: ApiRateLimitOption; checkOrigin?: boolean }
) {
  return async (req: Request, context: TContext): Promise<Response> => {
    try {
      const shouldCheckOrigin = options?.checkOrigin ?? (req.method !== "GET" && req.method !== "HEAD");
      if (shouldCheckOrigin && !isSameOriginRequest(req)) {
        return jsonError("Cross-origin request rejected.", 403);
      }

      const ip = extractClientIp(req);
      if (options?.rateLimit) {
        const limiter = rateLimit(
          `${options.rateLimit.prefix}_${ip}`,
          options.rateLimit.maxRequests,
          options.rateLimit.windowMs
        );
        if (!limiter.success) {
          const retrySeconds = Math.max(1, Math.ceil(options.rateLimit.windowMs / 1000));
          return jsonError(
            options.rateLimit.errorMessage || "Too many requests. Please wait before trying again.",
            429,
            { "Retry-After": String(retrySeconds) }
          );
        }
      }

      const response = await handler(req, context, { ip });
      return withNoStoreHeaders(response);
    } catch (error: unknown) {
      return handleApiException(error, "An unexpected server error occurred.");
    }
  };
}
