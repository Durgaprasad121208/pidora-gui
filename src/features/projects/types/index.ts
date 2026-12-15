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

export interface Health {
  ok: boolean;
  mongo: boolean;
  openai: boolean;
  model: string;
  icons: number;
  movicon_symbols: number;
}
