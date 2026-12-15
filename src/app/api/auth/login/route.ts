import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_BASE_URL } from '@/config/env';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/** Logs in at the backend and keeps the token in an httpOnly cookie (never readable by page scripts). */
export async function POST(req: NextRequest) {
  let res: Response;
  try {
    res = await fetch(`${BACKEND_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await req.text(),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { detail: `Backend not reachable at ${BACKEND_BASE_URL} – is START_STUDIO.bat running?` },
      { status: 502 },
    );
  }
  const data = await res.json().catch(() => ({ detail: 'Login failed' }));
  if (!res.ok) return NextResponse.json(data, { status: res.status });
  const out = NextResponse.json({ user: data.user });
  out.cookies.set('pidora_token', data.token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: data.expires_in ?? 12 * 3600,
    secure: req.nextUrl.protocol === 'https:',
  });
  return out;
}
