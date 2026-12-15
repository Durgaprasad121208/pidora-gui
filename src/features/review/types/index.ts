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
