import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_BASE_URL } from '@/config/env';

export { BACKEND_BASE_URL };

export interface ProxyOptions {
  targetPath: string;
  responseType?: 'json' | 'arraybuffer' | 'stream';
}

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'origin',
  'referer',
  'transfer-encoding',
]);

/**
 * Proxies an incoming Next.js App Router API request to the backend
 * server-side, eliminating browser CORS issues.
 */
export async function proxyApiRequest(
  req: NextRequest,
  { targetPath, responseType = 'json' }: ProxyOptions,
): Promise<NextResponse> {
  const url = new URL(req.url);
  const targetUrl = `${BACKEND_BASE_URL}${targetPath}${url.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  let body: BodyInit | undefined;
  if (!['GET', 'HEAD'].includes(req.method)) {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 0) {
      body = buf;
    }
  }

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    if (responseType === 'stream') {
      const resHeaders = new Headers();
      const ct = response.headers.get('content-type');
      if (ct) resHeaders.set('Content-Type', ct);
      return new NextResponse(response.body, {
        status: response.status,
        headers: resHeaders,
      });
    }

    if (responseType === 'arraybuffer') {
      if (response.ok) {
        const resHeaders = new Headers({
          'Content-Type': response.headers.get('content-type') || 'application/octet-stream',
        });
        const disp = response.headers.get('content-disposition');
        if (disp) resHeaders.set('Content-Disposition', disp);
        return new NextResponse(await response.arrayBuffer(), {
          status: response.status,
          headers: resHeaders,
        });
      }
      const text = await response.text();
      try {
        return NextResponse.json(JSON.parse(text), { status: response.status });
      } catch {
        return NextResponse.json({ detail: text || 'Failed to download file.' }, { status: response.status });
      }
    }

    const text = await response.text();
    if (!text) {
      return NextResponse.json(null, { status: response.status });
    }
    try {
      return NextResponse.json(JSON.parse(text), { status: response.status });
    } catch {
      return new NextResponse(text, {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') || 'text/plain' },
      });
    }
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { detail: `Backend not reachable at ${BACKEND_BASE_URL} – is START_STUDIO.bat running? (${reason})` },
      { status: 502 },
    );
  }
}

export default proxyApiRequest;
