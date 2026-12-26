import { NextResponse } from "next/server";
import { clearSession } from "@backend/lib/auth";
import { jsonSuccess } from "@backend/lib/api-auth";

export async function POST(req: Request) {
  await clearSession();
  const accept = req.headers.get("accept")?.toLowerCase() || "";
  if (accept.includes("application/json")) {
    return jsonSuccess({ success: true, message: "Signed out successfully." });
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

export async function GET(req: Request) {
  await clearSession();
  return NextResponse.redirect(new URL("/login", req.url));
}
