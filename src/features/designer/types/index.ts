import type { IconOption } from '@/features/tools/types';

export interface ScreenObject {
  id: string;
  kind: 'equipment' | 'valve' | 'display' | 'symbol';
  symbol_id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label: string | null;
  unit: string | null;
  color: string | null;
  icon: string | null;
  description: string | null;
}

export interface TextLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  kind: string;
  anchor: string;
}

export interface ScreenData {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  pipe_width: number;
  pipe_color: string;
  routing: 'clean' | 'drawing';
  objects: ScreenObject[];
  texts: TextLabel[];
}

export interface ScreenDoc {
  id: string;
  project_id: string;
  drawing_id: string;
  index: number;
  name: string;
  version: number;
  updated_at: string;
  data?: ScreenData;
  counts?: { objects: number; pipes: number };
}

export interface ScreenVersion {
  version: number;
  note: string;
  source: string;
  at: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  actions?: string[];
  version?: number | null;
  suggestions?: { title: string; target_ids: string[]; options: IconOption[] };
  question?: { question: string; options: string[] };
  images?: string[];
  screen?: { screen_id: string; name: string; summary: string };
  status?: string;
  error?: string;
  at?: string;
}

export interface AutoIconGroup {
  code: string;
  symbol_id: string;
  labels: string[];
  crop: string | null;
  options: IconOption[];
  chosen: string | null;
  state: 'waiting' | 'cropping' | 'drawing' | 'done' | 'reused' | 'failed';
  error: string | null;
}

export interface AutoIcons {
  status: 'idle' | 'running' | 'done' | 'failed';
  error?: string | null;
  groups: AutoIconGroup[];
}
