import { API_ENDPOINTS } from '@/constants/endpoints';
import { jsonInit, request } from '@/lib/api/apiClient';
import type { Paged, User, UserInput, UserQuery } from '../types';

export const authService = {
  login: (username: string, password: string) =>
    request<{ user: User }>(API_ENDPOINTS.AUTH.LOGIN, jsonInit('POST', { username, password })),
  logout: () => request<{ ok: boolean }>(API_ENDPOINTS.AUTH.LOGOUT, jsonInit('POST')),
  me: () => request<User>(API_ENDPOINTS.AUTH.ME),
  changePassword: (current: string, next: string) =>
    request<{ ok: boolean }>(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, jsonInit('POST', { current, new: next })),
  users: (q: UserQuery = {}) => {
    const qs = new URLSearchParams(
      Object.entries(q)
        .filter(([, v]) => v !== undefined && v !== '')
        .map(([k, v]) => [k, String(v)]),
    ).toString();
    return request<Paged<User>>(`${API_ENDPOINTS.USERS.BASE}${qs ? `?${qs}` : ''}`);
  },
  createUser: (u: UserInput) => request<User>(API_ENDPOINTS.USERS.BASE, jsonInit('POST', u)),
  updateUser: (id: string, u: UserInput) => request<User>(API_ENDPOINTS.USERS.BY_ID(id), jsonInit('PUT', u)),
  deleteUser: (id: string) => request<{ ok: boolean }>(API_ENDPOINTS.USERS.BY_ID(id), jsonInit('DELETE')),
};

export default authService;
