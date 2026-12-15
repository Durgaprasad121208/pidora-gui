import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/api/apiProxy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type RouteContext = { params: Promise<{ id: string; platform: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const { id, platform } = await context.params;
  return proxyApiRequest(req, {
    targetPath: `/api/drawings/${id}/export/${platform}`,
    responseType: 'arraybuffer',
  });
}
