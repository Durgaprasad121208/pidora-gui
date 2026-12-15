import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/api/apiProxy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyApiRequest(req, { targetPath: `/api/screens/${id}/chat` });
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyApiRequest(req, {
    targetPath: `/api/screens/${id}/chat`,
    responseType: 'stream',
  });
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyApiRequest(req, { targetPath: `/api/screens/${id}/chat` });
}
