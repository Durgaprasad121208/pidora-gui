import { NextRequest } from 'next/server';
import { proxyApiRequest } from '@/lib/api/apiProxy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type RouteContext = { params: Promise<{ id: string; tag: string }> };

export async function PUT(req: NextRequest, context: RouteContext) {
  const { id, tag } = await context.params;
  return proxyApiRequest(req, { targetPath: `/api/drawings/${id}/engineering/devices/${encodeURIComponent(tag)}` });
}
