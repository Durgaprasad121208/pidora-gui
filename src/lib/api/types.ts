import type { ChatMessage } from '@/features/designer/types';

/** AI chat: streamed NDJSON events from the backend. */
export type ChatEvent =
  | { type: 'text'; delta: string }
  | { type: 'action'; summary: string; details: string[]; version: number }
  | {
      type: 'suggestions';
      title: string;
      target_ids: string[];
      options: ChatMessage['suggestions'] extends infer S ? (S extends { options: infer O } ? O : never) : never;
    }
  | { type: 'question'; question: string; options: string[] }
  | { type: 'status'; message: string }
  | { type: 'screen_created'; screen_id: string; name: string; summary: string }
  | { type: 'error'; message: string }
  | { type: 'done' };
