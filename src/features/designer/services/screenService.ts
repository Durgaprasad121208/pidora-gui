import { API_ENDPOINTS } from '@/constants/endpoints';
import type { ChatMessage, ScreenDoc, ScreenVersion } from '../types';
import type { Platform } from '@/features/projects/types';
import { apiUrl, BACKEND_BASE_URL, jsonInit, request } from '@/lib/api/apiClient';
import type { ChatEvent } from '@/lib/api/types';

export const screenService = {
  screens: (did: string) => request<ScreenDoc[]>(API_ENDPOINTS.DRAWINGS.SCREENS(did)),
  screen: (id: string) => request<ScreenDoc>(API_ENDPOINTS.SCREENS.BY_ID(id)),
  ops: (id: string, ops: unknown[], note = '', logToChat = false) =>
    request<{ version: number; done: string[]; screen: ScreenDoc }>(
      API_ENDPOINTS.SCREENS.OPS(id),
      jsonInit('POST', { ops, note, log_to_chat: logToChat }),
    ),
  undo: (id: string) =>
    request<{ version: number; note: string; screen: ScreenDoc }>(API_ENDPOINTS.SCREENS.UNDO(id), jsonInit('POST')),
  versions: (id: string) => request<ScreenVersion[]>(API_ENDPOINTS.SCREENS.VERSIONS(id)),
  chatHistory: (id: string) => request<ChatMessage[]>(API_ENDPOINTS.SCREENS.CHAT(id)),
  clearChat: (id: string) => request<{ ok: boolean }>(API_ENDPOINTS.SCREENS.CHAT(id), jsonInit('DELETE')),
  previewUrl: (id: string, platform: Platform, version: number) =>
    apiUrl(API_ENDPOINTS.SCREENS.PREVIEW(id, platform, version)),
  movscrUrl: (sid: string) => apiUrl(API_ENDPOINTS.SCREENS.EXPORT_MOVSCR(sid)),
  chatImageUrl: (name: string) => apiUrl(API_ENDPOINTS.CHAT_IMAGES(name)),
  adopt: (sid: string, fromScreen: string, deleteSource = true) =>
    request<{ version: number; screen: ScreenDoc }>(
      API_ENDPOINTS.SCREENS.ADOPT(sid),
      jsonInit('POST', { from_screen: fromScreen, delete_source: deleteSource }),
    ),
  deleteScreen: (id: string) => request<{ ok: boolean }>(API_ENDPOINTS.SCREENS.BY_ID(id), jsonInit('DELETE')),
};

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
    res = await fetch(apiUrl(API_ENDPOINTS.SCREENS.CHAT(screenId)), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, platform, images }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    onEvent({ type: 'error', message: `Backend not reachable at ${BACKEND_BASE_URL}` });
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
