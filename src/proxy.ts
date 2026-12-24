import type { NextRequest } from "next/server";
import { handleProxyRequest } from "@backend/proxy";

export function proxy(request: NextRequest) {
  return handleProxyRequest(request);
}

export const config = {
  matcher: ["/api/:path*", "/dashboard/:path*", "/admin/:path*"],
};
