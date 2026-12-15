import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/api/apiProxy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type RouteContext = { params: Promise<{ id: string; kind: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const { id, kind } = await context.params;
  return proxyApiRequest(req, {
    targetPath: `/api/drawings/${id}/engineering/code/${kind}`,
    responseType: 'arraybuffer',
  });
}
