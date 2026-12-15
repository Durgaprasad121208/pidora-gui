import type {
  ChatMessage,
  Drawing,
  DrawingItems,
  AutoIcons,
  Health,
  IconOption,
  Platform,
  Project,
  ScreenDoc,
  ScreenVersion,
} from './types';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8100').replace(/\/$/, '');
export const apiUrl = (path: string) => `${API_URL}${path}`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), init);
  } catch {
    throw new Error(`Backend not reachable at ${API_URL} – is START_STUDIO.bat running?`);
  }
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail ?? body);
    } catch {
      /* not JSON */
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const api = {
  health: () => request<Health>('/api/health'),

  projects: () => request<Project[]>('/api/projects'),
  project: (id: string) => request<Project>(`/api/projects/${id}`),
  createProject: (p: Partial<Project>) => request<Project>('/api/projects', json('POST', p)),
  updateProject: (id: string, p: Partial<Project>) => request<Project>(`/api/projects/${id}`, json('PATCH', p)),
  deleteProject: (id: string) => request<{ ok: boolean }>(`/api/projects/${id}`, json('DELETE')),

  drawings: (pid: string) => request<Drawing[]>(`/api/projects/${pid}/drawings`),
  drawing: (id: string) => request<Drawing>(`/api/drawings/${id}`),
  drawingItems: (id: string) => request<DrawingItems>(`/api/drawings/${id}/items`),
  uploadDrawing: (pid: string, pdf: File, mil?: File | null, title?: string) => {
    const fd = new FormData();
    fd.append('pdf', pdf);
    if (mil) fd.append('mil', mil);
    if (title) fd.append('title', title);
    return request<Drawing>(`/api/projects/${pid}/drawings`, { method: 'POST', body: fd });
  },
  regenerate: (id: string) => request<{ ok: boolean }>(`/api/drawings/${id}/regenerate`, json('POST')),
  deleteDrawing: (id: string) => request<{ ok: boolean }>(`/api/drawings/${id}`, json('DELETE')),

  screens: (did: string) => request<ScreenDoc[]>(`/api/drawings/${did}/screens`),
  screen: (id: string) => request<ScreenDoc>(`/api/screens/${id}`),
  ops: (id: string, ops: unknown[], note = '', logToChat = false) =>
    request<{ version: number; done: string[]; screen: ScreenDoc }>(
      `/api/screens/${id}/ops`,
      json('POST', { ops, note, log_to_chat: logToChat }),
    ),
  undo: (id: string) =>
    request<{ version: number; note: string; screen: ScreenDoc }>(`/api/screens/${id}/undo`, json('POST')),
  versions: (id: string) => request<ScreenVersion[]>(`/api/screens/${id}/versions`),
  chatHistory: (id: string) => request<ChatMessage[]>(`/api/screens/${id}/chat`),
  clearChat: (id: string) => request<{ ok: boolean }>(`/api/screens/${id}/chat`, json('DELETE')),

  previewUrl: (id: string, platform: Platform, version: number) =>
    apiUrl(`/api/screens/${id}/preview.svg?platform=${platform}&v=${version}`),
  pageUrl: (did: string, page: number) => apiUrl(`/api/drawings/${did}/page/${page}.png`),
  exportUrl: (did: string, platform: Platform) => apiUrl(`/api/drawings/${did}/export/${platform}`),
  movscrUrl: (sid: string) => apiUrl(`/api/screens/${sid}/export.movscr`),
  chatImageUrl: (name: string) => apiUrl(`/api/chat-images/${name}`),
  autoIcons: (did: string) => request<AutoIcons>(`/api/drawings/${did}/auto-icons`),
  startAutoIcons: (did: string, includeAll = false, redraw = false) =>
    request<AutoIcons>(`/api/drawings/${did}/auto-icons`, json('POST', { include_all: includeAll, redraw })),
  chooseAutoIcon: (did: string, code: string, icon: string) =>
    request<{ changed: number }>(`/api/drawings/${did}/auto-icons/choose`, json('POST', { code, icon })),
  adopt: (sid: string, fromScreen: string, deleteSource = true) =>
    request<{ version: number; screen: ScreenDoc }>(
      `/api/screens/${sid}/adopt`,
      json('POST', { from_screen: fromScreen, delete_source: deleteSource }),
    ),
  deleteScreen: (id: string) => request<{ ok: boolean }>(`/api/screens/${id}`, json('DELETE')),
  screenFromImage: (did: string, image: File | Blob, name = '') => {
    const fd = new FormData();
    fd.append('image', image, (image as File).name || 'screenshot.png');
    fd.append('name', name);
    return request<{ id: string; name: string }>(`/api/drawings/${did}/screens/from-image`, { method: 'POST', body: fd });
  },
  generateIcons: (prompt: string, n = 3) =>
    request<IconOption[]>('/api/icons/generate', json('POST', { prompt, n })),
  generatedIcons: () =>
    request<{ id: string; name: string; prompt: string; kind: string; created_at: string }[]>('/api/icons/generated'),
  deleteGeneratedIcon: (id: string) => request<{ ok: boolean }>(`/api/icons/gen/${id}`, json('DELETE')),
};

/** AI chat: streamed NDJSON events from the backend. */
export type ChatEvent =
  | { type: 'text'; delta: string }
  | { type: 'action'; summary: string; details: string[]; version: number }
  | { type: 'suggestions'; title: string; target_ids: string[]; options: ChatMessage['suggestions'] extends infer S ? S extends { options: infer O } ? O : never : never }
  | { type: 'question'; question: string; options: string[] }
  | { type: 'status'; message: string }
  | { type: 'screen_created'; screen_id: string; name: string; summary: string }
  | { type: 'error'; message: string }
  | { type: 'done' };

export async function streamChat(
  screenId: string,
  message: string,
  platform: Platform,
  onEvent: (e: ChatEvent) => void,
  signal?: AbortSignal,
  images: string[] = [],
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(apiUrl(`/api/screens/${screenId}/chat`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, platform, images }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    onEvent({ type: 'error', message: `Backend not reachable at ${API_URL}` });
    onEvent({ type: 'done' });
    return;
  }
  if (!res.ok || !res.body) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      msg = (await res.json()).detail ?? msg;
    } catch {
      /* not JSON */
    }
    onEvent({ type: 'error', message: msg });
    onEvent({ type: 'done' });
    return;
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl = buf.indexOf('\n');
    while (nl >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) {
        try {
          onEvent(JSON.parse(line) as ChatEvent);
        } catch {
          /* partial line */
        }
      }
      nl = buf.indexOf('\n');
    }
  }
}
