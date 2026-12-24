import { NextResponse } from "next/server";
import { clearSession } from "@backend/lib/auth";

export async function POST(req: Request) {
  await clearSession();
  return NextResponse.redirect(new URL("/login", req.url));
}

export async function GET(req: Request) {
  await clearSession();
  return NextResponse.redirect(new URL("/login", req.url));
}
