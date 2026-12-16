import { NextResponse } from "next/server";

// Old links used capitalised paths (/BucketList, /Projects…); send them to the lowercase route.
export function middleware(req) {
  const { pathname } = req.nextUrl;
  const lower = pathname.toLowerCase();
  if (lower === pathname) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = lower;
  return NextResponse.redirect(url, 308);
}

export const config = { matcher: ["/((?!_next|.*\\..*).*)"] };
