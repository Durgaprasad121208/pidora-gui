import { API_ENDPOINTS } from '@/constants/endpoints';
import type { Health, Project } from '../types';
import { jsonInit, request } from '@/lib/api/apiClient';

export const projectService = {
  health: () => request<Health>(API_ENDPOINTS.HEALTH),
  projects: () => request<Project[]>(API_ENDPOINTS.PROJECTS.BASE),
  project: (id: string) => request<Project>(API_ENDPOINTS.PROJECTS.BY_ID(id)),
  createProject: (p: Partial<Project>) => request<Project>(API_ENDPOINTS.PROJECTS.BASE, jsonInit('POST', p)),
  updateProject: (id: string, p: Partial<Project>) =>
    request<Project>(API_ENDPOINTS.PROJECTS.BY_ID(id), jsonInit('PATCH', p)),
  deleteProject: (id: string) => request<{ ok: boolean }>(API_ENDPOINTS.PROJECTS.BY_ID(id), jsonInit('DELETE')),
};
