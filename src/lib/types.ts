export type Platform = 'movicon' | 'wincc';

export interface Project {
  id: string;
  name: string;
  client: string;
  description: string;
  platform: Platform;
  created_at: string;
  updated_at: string;
  drawings?: number;
  screens?: number;
}

export interface LegendCheck {
  function: string;
  description?: string;
  found: number;
  legend: number | null;
  status: string;
}

export interface DrawingSummary {
  pages: number;
  equipment: number;
  valves: number;
  instruments: number;
  streams: number;
  by_function: Record<string, number>;
  legend: LegendCheck[];
  title_block: Record<string, string>;
}

export interface MilCheck {
  error?: string;
  compared_sections?: string[];
  matched?: string[];
  mil_only?: string[];
  pid_only?: string[];
}

export interface Drawing {
  id: string;
  project_id: string;
  filename: string;
  title: string;
  mil_filename: string | null;
  status: 'queued' | 'processing' | 'ready' | 'failed';
  step: string | null;
  error?: string | null;
  summary?: DrawingSummary;
  mil_check?: MilCheck | null;
  screen_count?: number;
  created_at: string;
  updated_at: string;
}

export interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DrawingItems {
  equipment: { tag: string; type: string; page: number; bbox: BBox; review: boolean }[];
  tags: { tag: string; function: string; page: number; bbox: BBox; valve: boolean }[];
  streams: { text: string; page: number }[];
  pages: { index: number; width: number; height: number }[];
}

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

export interface IconOption {
  id: string;
  label: string;
  source: string;
  preview: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  actions?: string[];
  version?: number | null;
  suggestions?: { title: string; target_ids: string[]; options: IconOption[] };
  question?: { question: string; options: string[] };
  images?: string[];                    // attached screenshots (stored names) / local previews
  screen?: { screen_id: string; name: string; summary: string };
  status?: string;                      // "Drawing 3 icon options…" while the AI works
  error?: string;
  at?: string;
}

export interface Health {
  ok: boolean;
  mongo: boolean;
  openai: boolean;
  model: string;
  icons: number;
  movicon_symbols: number;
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
