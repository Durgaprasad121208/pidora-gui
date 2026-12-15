import { API_ENDPOINTS } from '@/constants/endpoints';
import type { AutoIcons } from '@/features/designer/types';
import type { Platform } from '@/features/projects/types';
import type { Drawing, DrawingItems } from '../types';
import { apiUrl, jsonInit, request } from '@/lib/api/apiClient';

export const drawingService = {
  drawings: (pid: string) => request<Drawing[]>(API_ENDPOINTS.PROJECTS.DRAWINGS(pid)),
  drawing: (id: string) => request<Drawing>(API_ENDPOINTS.DRAWINGS.BY_ID(id)),
  drawingItems: (id: string) => request<DrawingItems>(API_ENDPOINTS.DRAWINGS.ITEMS(id)),
  uploadDrawing: (pid: string, pdf: File, mil?: File | null, title?: string) => {
    const fd = new FormData();
    fd.append('pdf', pdf);
    if (mil) fd.append('mil', mil);
    if (title) fd.append('title', title);
    return request<Drawing>(API_ENDPOINTS.PROJECTS.DRAWINGS(pid), { method: 'POST', body: fd });
  },
  regenerate: (id: string) => request<{ ok: boolean }>(API_ENDPOINTS.DRAWINGS.REGENERATE(id), jsonInit('POST')),
  deleteDrawing: (id: string) => request<{ ok: boolean }>(API_ENDPOINTS.DRAWINGS.BY_ID(id), jsonInit('DELETE')),
  pageUrl: (did: string, page: number) => apiUrl(API_ENDPOINTS.DRAWINGS.PAGE(did, page)),
  exportUrl: (did: string, platform: Platform) => apiUrl(API_ENDPOINTS.DRAWINGS.EXPORT(did, platform)),
  reportUrl: (did: string) => apiUrl(API_ENDPOINTS.DRAWINGS.REPORT(did)),
  autoIcons: (did: string) => request<AutoIcons>(API_ENDPOINTS.DRAWINGS.AUTO_ICONS(did)),
  startAutoIcons: (did: string, includeAll = false, redraw = false) =>
    request<AutoIcons>(API_ENDPOINTS.DRAWINGS.AUTO_ICONS(did), jsonInit('POST', { include_all: includeAll, redraw })),
  chooseAutoIcon: (did: string, code: string, icon: string) =>
    request<{ changed: number }>(API_ENDPOINTS.DRAWINGS.AUTO_ICONS_CHOOSE(did), jsonInit('POST', { code, icon })),
  screenFromImage: (did: string, image: File | Blob, name = '') => {
    const fd = new FormData();
    fd.append('image', image, (image as File).name || 'screenshot.png');
    fd.append('name', name);
    return request<{ id: string; name: string }>(API_ENDPOINTS.DRAWINGS.SCREEN_FROM_IMAGE(did), {
      method: 'POST',
      body: fd,
    });
  },
};
