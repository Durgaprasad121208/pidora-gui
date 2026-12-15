import { API_ENDPOINTS } from '@/constants/endpoints';
import type { LadderData } from '../components/LadderView';
import type { Device, Engineering, Interlock, Logic, Loop, Sequence } from '../types';
import { apiUrl, jsonInit, request } from '@/lib/api/apiClient';

export const engineeringService = {
  engineering: (did: string) => request<Engineering>(API_ENDPOINTS.DRAWINGS.ENGINEERING.BASE(did)),
  saveDevice: (did: string, tag: string, changes: Partial<Device>) =>
    request<{ ok: boolean }>(API_ENDPOINTS.DRAWINGS.ENGINEERING.DEVICE(did, tag), jsonInit('PUT', { changes })),
  saveLogic: (did: string, logic: Partial<Logic>) =>
    request<Logic>(API_ENDPOINTS.DRAWINGS.ENGINEERING.LOGIC(did), jsonInit('PUT', logic)),
  proposeLoops: (did: string) =>
    request<{ loops: Loop[] }>(API_ENDPOINTS.DRAWINGS.ENGINEERING.PROPOSE_LOOPS(did), jsonInit('POST')),
  draftInterlocks: (did: string) =>
    request<{ interlocks: Interlock[] }>(API_ENDPOINTS.DRAWINGS.ENGINEERING.DRAFT_INTERLOCKS(did), jsonInit('POST')),
  draftSequences: (did: string, procedure: string, file?: File | null) => {
    const fd = new FormData();
    fd.append('procedure', procedure);
    if (file) fd.append('file', file);
    return request<{ sequences: Sequence[] }>(API_ENDPOINTS.DRAWINGS.ENGINEERING.DRAFT_SEQUENCES(did), {
      method: 'POST',
      body: fd,
    });
  },
  listsUrl: (did: string) => apiUrl(API_ENDPOINTS.DRAWINGS.ENGINEERING.LISTS(did)),
  plcUrl: (did: string) => apiUrl(API_ENDPOINTS.DRAWINGS.ENGINEERING.PLC(did)),
  codeUrl: (did: string, kind: 'scl' | 'ob' | 'plcopen') => apiUrl(API_ENDPOINTS.DRAWINGS.ENGINEERING.CODE(did, kind)),
  uploadControlPhilosophy: (did: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ sequences: number; interlocks: number; setpoints: number; permissives: number; unmapped: string[] }>(
      API_ENDPOINTS.DRAWINGS.ENGINEERING.CONTROL_PHILOSOPHY(did),
      { method: 'POST', body: fd },
    );
  },
  ladder: (did: string) => request<LadderData>(API_ENDPOINTS.DRAWINGS.ENGINEERING.LADDER(did)),
  ladderZipUrl: (did: string) => apiUrl(API_ENDPOINTS.DRAWINGS.ENGINEERING.LADDER_ZIP(did)),
  ladderBlockUrl: (did: string, block: string) => apiUrl(API_ENDPOINTS.DRAWINGS.ENGINEERING.LADDER_BLOCK(did, block)),
  engineeringAi: (did: string, message: string, history: { role: string; text: string }[]) =>
    request<{ reply: string; changed: string[]; unmapped: string[]; questions: string[]; suggestions: string[] }>(
      API_ENDPOINTS.DRAWINGS.ENGINEERING.AI(did),
      jsonInit('POST', { message, history }),
    ),
};
