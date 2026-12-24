"use client";

import { toast } from "./toast-bus";

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  toastError?: boolean;
  toastSuccess?: boolean;
  successMessage?: string;
  redirectOnUnauthorized?: boolean;
}

export interface ApiResponseResult<T = Record<string, any>> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  message: string | null;
  response: Response | null;
}

export interface ApiRequestContext {
  url: string;
  init: RequestInit;
  options: ApiRequestOptions;
}

type RequestInterceptor = (ctx: ApiRequestContext) => ApiRequestContext | Promise<ApiRequestContext>;
type ResponseInterceptor = <T>(
  result: ApiResponseResult<T>,
  ctx: ApiRequestContext
) => ApiResponseResult<T> | Promise<ApiResponseResult<T>>;

const AUTH_EXEMPT_401_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/register",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
]);

let unauthorizedRedirectHandler: ((path: string) => void) | null = null;

export function registerUnauthorizedHandler(handler: ((path: string) => void) | null) {
  unauthorizedRedirectHandler = handler;
}

const defaultRequestInterceptor: RequestInterceptor = (ctx) => {
  const headers = new Headers(ctx.init.headers);
  headers.set("Accept", "application/json");
  headers.set("X-Requested-With", "fetch");

  let serializedBody: BodyInit | undefined;
  if (ctx.options.body !== undefined) {
    if (
      typeof ctx.options.body === "string" ||
      ctx.options.body instanceof FormData ||
      ctx.options.body instanceof URLSearchParams
    ) {
      serializedBody = ctx.options.body;
    } else {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      serializedBody = JSON.stringify(ctx.options.body);
    }
  }

  return {
    ...ctx,
    init: {
      ...ctx.init,
      credentials: ctx.init.credentials ?? "same-origin",
      headers,
      body: serializedBody,
    },
  };
};

const defaultResponseInterceptor: ResponseInterceptor = (result, ctx) => {
  const method = (ctx.init.method || "GET").toUpperCase();
  const shouldToastError = ctx.options.toastError ?? true;
  const shouldToastSuccess = ctx.options.toastSuccess ?? method !== "GET";
  const shouldRedirectOn401 =
    ctx.options.redirectOnUnauthorized ?? !AUTH_EXEMPT_401_PATHS.has(ctx.url.split("?")[0]);

  if (!result.ok) {
    const backendError = result.error || "Request failed. Please try again.";
    if (shouldToastError) {
      toast.error(backendError);
    }

    if (result.status === 401 && shouldRedirectOn401 && typeof window !== "undefined") {
      if (!window.location.pathname.startsWith("/login") && unauthorizedRedirectHandler) {
        unauthorizedRedirectHandler("/login");
      }
    }

    return result;
  }

  const backendSuccess = result.message || ctx.options.successMessage || null;
  if (shouldToastSuccess && backendSuccess) {
    toast.success(backendSuccess);
  }

  return result;
};

/**
 * Centralized client API interceptor: attaches JSON/auth headers,
 * reads backend `{ error, message }` payloads, triggers toast alerts,
 * and handles global 401 session expiration redirects.
 */
export async function apiFetch<T = Record<string, any>>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<ApiResponseResult<T>> {
  const {
    body: _rawBody,
    toastError: _te,
    toastSuccess: _ts,
    successMessage: _sm,
    redirectOnUnauthorized: _ru,
    ...fetchInit
  } = options;

  const ctx = await defaultRequestInterceptor({
    url,
    init: fetchInit,
    options,
  });

  try {
    const response = await fetch(ctx.url, ctx.init);
    const parsedData = (await response.json().catch(() => null)) as T | null;

    const record = parsedData && typeof parsedData === "object" ? (parsedData as Record<string, any>) : null;
    const errorText =
      !response.ok
        ? (typeof record?.error === "string" && record.error) ||
          (typeof record?.message === "string" && record.message) ||
          `Request failed with status ${response.status}`
        : null;
    const messageText =
      response.ok && typeof record?.message === "string" ? record.message : null;

    return await defaultResponseInterceptor<T>(
      {
        ok: response.ok,
        status: response.status,
        data: parsedData,
        error: errorText,
        message: messageText,
        response,
      },
      ctx
    );
  } catch {
    return await defaultResponseInterceptor<T>(
      {
        ok: false,
        status: 0,
        data: null,
        error: "Network error. Please check your connection and try again.",
        message: null,
        response: null,
      },
      ctx
    );
  }
}

export const apiClient = {
  get: <T = Record<string, any>>(url: string, options?: Omit<ApiRequestOptions, "method">) =>
    apiFetch<T>(url, { ...options, method: "GET" }),
  post: <T = Record<string, any>>(url: string, body?: unknown, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiFetch<T>(url, { ...options, method: "POST", body }),
  put: <T = Record<string, any>>(url: string, body?: unknown, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiFetch<T>(url, { ...options, method: "PUT", body }),
  patch: <T = Record<string, any>>(url: string, body?: unknown, options?: Omit<ApiRequestOptions, "method" | "body">) =>
    apiFetch<T>(url, { ...options, method: "PATCH", body }),
  delete: <T = Record<string, any>>(url: string, options?: Omit<ApiRequestOptions, "method">) =>
    apiFetch<T>(url, { ...options, method: "DELETE" }),
};
