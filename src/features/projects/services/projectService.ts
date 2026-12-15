import { API_ENDPOINTS } from '@/constants/endpoints';
import type { Paged } from '@/types';
import type { Health, Project, ProjectQuery } from '../types';
import { jsonInit, request } from '@/lib/api/apiClient';

export const projectService = {
  health: () => request<Health>(API_ENDPOINTS.HEALTH),
  projects: (q: ProjectQuery = {}) => {
    const qs = new URLSearchParams(
      Object.entries(q)
        .filter(([, v]) => v !== undefined && v !== '')
        .map(([k, v]) => [k, String(v)]),
    ).toString();
    return request<Paged<Project>>(`${API_ENDPOINTS.PROJECTS.BASE}${qs ? `?${qs}` : ''}`);
  },
  project: (id: string) => request<Project>(API_ENDPOINTS.PROJECTS.BY_ID(id)),
  createProject: (p: Partial<Project>) => request<Project>(API_ENDPOINTS.PROJECTS.BASE, jsonInit('POST', p)),
  updateProject: (id: string, p: Partial<Project>) =>
    request<Project>(API_ENDPOINTS.PROJECTS.BY_ID(id), jsonInit('PATCH', p)),
  deleteProject: (id: string) => request<{ ok: boolean }>(API_ENDPOINTS.PROJECTS.BY_ID(id), jsonInit('DELETE')),
};
