export type DeviceKind = 'onoff_valve' | 'control_valve' | 'manual_valve' | 'motor' | 'transmitter' | 'switch';

export interface Device {
  tag: string;
  label: string;
  kind: DeviceKind;
  fn: string;
  service: string;
  equipment: string;
  screen: string;
  screen_id?: string;
  hmi?: string;
  unit?: string;
  lo?: number;
  hi?: number;
  range_from?: string;
  alarms?: string[];
  lim_HH?: number;
  lim_H?: number;
  lim_L?: number;
  lim_LL?: number;
}

export interface IoRow {
  signal: string;
  tag: string;
  io: 'DI' | 'DO' | 'AI' | 'AO';
  address: string;
  datatype: string;
  card: string;
  channel: number;
  desc: string;
  range?: string;
}

export interface AlarmRow {
  tag: string;
  alarm: string;
  type: string;
  class: string;
  limit: number | null;
  unit: string;
  text: string;
}

export interface Loop {
  id: string;
  cv: string;
  pv: string;
  type: string;
  sp: number;
  unit: string;
  kp: number;
  ti: number;
  direct: boolean;
  why?: string;
}

export interface Cause {
  sp?: string;
  tag?: string;
  kind: string;
  value?: number;
}

export interface Effect {
  tag?: string;
  sequence?: string;
  action: 'close' | 'open' | 'stop' | 'abort';
}

export interface Interlock {
  id: string;
  description: string;
  causes: Cause[];
  effects: Effect[];
  approved: boolean;
  source?: string;
}

export interface SeqAction {
  tag: string;
  action: 'open' | 'close' | 'start' | 'stop' | 'setpoint';
  value?: number;
}

export interface SeqTransition {
  type: 'timer' | 'condition' | 'operator';
  sp?: string;
  message?: string;
  seconds?: number;
  tag?: string;
  kind?: string;
  value?: number;
}

export interface SeqStep {
  name: string;
  actions: SeqAction[];
  transition: SeqTransition;
}

export interface Sequence {
  name: string;
  description: string;
  steps: SeqStep[];
  approved: boolean;
  source?: string;
}

export interface Logic {
  loops: Loop[];
  interlocks: Interlock[];
  sequences: Sequence[];
}

export interface Engineering {
  model: {
    title: string;
    devices: Device[];
    equipment: { tag: string; label: string; type: string }[];
    streams: string[];
  };
  io: IoRow[];
  alarms: AlarmRow[];
  hmi_tags: { name: string; type: string; plc: string; desc: string }[];
  logic: Logic;
  procedure: string;
  cp?: { filename: string; uploaded_at: string; chars: number } | null;
  setpoints?: { name: string; text: string; unit: string; kind: 'value' | 'time' }[];
  permissives?: { description: string; conditions: Cause[] }[];
  cp_unmapped?: string[];
}
