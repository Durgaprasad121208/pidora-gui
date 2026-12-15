import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  const out = NextResponse.json({ ok: true });
  out.cookies.set('pidora_token', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return out;
}
