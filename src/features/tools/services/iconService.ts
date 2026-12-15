import { API_ENDPOINTS } from '@/constants/endpoints';
import type { IconOption } from '../types';
import { jsonInit, request } from '@/lib/api/apiClient';

export const iconService = {
  generateIcons: (prompt: string, n = 3) =>
    request<IconOption[]>(API_ENDPOINTS.ICONS.GENERATE, jsonInit('POST', { prompt, n })),
  generatedIcons: () =>
    request<{ id: string; name: string; prompt: string; kind: string; created_at: string }[]>(
      API_ENDPOINTS.ICONS.GENERATED,
    ),
  deleteGeneratedIcon: (id: string) =>
    request<{ ok: boolean }>(API_ENDPOINTS.ICONS.DELETE_GENERATED(id), jsonInit('DELETE')),
};
