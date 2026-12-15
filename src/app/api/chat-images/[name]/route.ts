import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/api/apiProxy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type RouteContext = { params: Promise<{ name: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const { name } = await context.params;
  return proxyApiRequest(req, {
    targetPath: `/api/chat-images/${name}`,
    responseType: 'arraybuffer',
  });
}
