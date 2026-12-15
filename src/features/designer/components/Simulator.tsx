'use client';

/**
 * Live simulation of one screen, driven by the same engineering model and control logic the PLC code is
 * generated from: valves (click to operate in MANUAL), motors, PI control loops, interlocks, sequences and
 * alarms, on a simple process model (levels fill from open valves, loops pull their measurement towards the
 * valve output). It is for demonstrating and checking the logic – not a dynamic process simulator.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Segmented, Select, Space, Tag, Tooltip } from 'antd';
import { OctagonX, Play, RotateCcw, SkipForward, Square } from 'lucide-react';
import { api } from '@/lib/api';
import type { ScreenObject } from '../types';
import type { Device, Engineering, Interlock, Sequence } from '@/features/engineering/types';
import styles from '../Designer.module.css';

type VState = { pos: number; req: boolean; man: boolean; ilk: boolean; fault: boolean };
type MState = { run: boolean; req: boolean; man: boolean; ilk: boolean };
interface SeqRun {
  step: number; // index, -1 idle
  t: number; // seconds in step
  next: boolean; // operator confirmed
}
interface Sim {
  t: number;
  auto: boolean;
  estop: boolean;
  pv: Record<string, number>;
  v: Record<string, VState>;
  m: Record<string, MState>;
  out: Record<string, number>; // loop outputs 0..1
  integ: Record<string, number>;
  sp: Record<string, number>;
  seq: Record<string, SeqRun>;
  latched: Record<string, boolean>; // interlocks tripped (latched until RESET)
}

const isLevel = (d: Device) => /^L|LT$|RLT/.test(d.fn) || (d.unit || '').includes('%');
const limits = (d: Device) => {
  const span = (d.hi ?? 100) - (d.lo ?? 0);
  const lo = d.lo ?? 0;
  return {
    HH: d.lim_HH ?? lo + span * 0.95,
    H: d.lim_H ?? lo + span * 0.85,
    L: d.lim_L ?? lo + span * 0.15,
    LL: d.lim_LL ?? lo + span * 0.05,
  };
};

function initial(eng: Engineering): Sim {
  const s: Sim = { t: 0, auto: false, estop: false, pv: {}, v: {}, m: {}, out: {}, integ: {}, sp: {}, seq: {}, latched: {} };
  for (const d of eng.model.devices) {
    if (d.kind === 'transmitter') {
      const lo = d.lo ?? 0,
        hi = d.hi ?? 100;
      s.pv[d.tag] = lo + (hi - lo) * (isLevel(d) ? 0.3 : 0.35);
    } else if (d.kind === 'onoff_valve' || d.kind === 'control_valve') {
      s.v[d.tag] = { pos: 0, req: false, man: false, ilk: false, fault: false };
    } else if (d.kind === 'motor') {
      s.m[d.tag] = { run: false, req: false, man: false, ilk: false };
    }
  }
  for (const lp of eng.logic.loops) {
    s.out[lp.id] = 0;
    s.integ[lp.id] = 0;
    s.sp[lp.id] = lp.sp;
  }
  for (const q of eng.logic.sequences) s.seq[q.name] = { step: -1, t: 0, next: false };
  return s;
}

/** Set points are entered on the HMI: the simulation uses 60 % / 20 % of the transmitter range. */
function spValue(d: Device | undefined, kind?: string) {
  const lo = d?.lo ?? 0,
    hi = d?.hi ?? 100;
  return kind === '<=' || kind === '<' ? lo + (hi - lo) * 0.2 : lo + (hi - lo) * 0.6;
}

function causeTrue(s: Sim, dev: Record<string, Device>, c: { tag?: string; kind: string; value?: number }, sw: Record<string, boolean>) {
  if (c.kind === 'estop') return s.estop;
  const d = c.tag ? dev[c.tag] : undefined;
  if (!d || !c.tag) return false;
  if (d.kind === 'transmitter') {
    const pv = s.pv[c.tag],
      L = limits(d);
    switch (c.kind) {
      case 'HH': return pv >= L.HH;
      case 'H': return pv >= L.H;
      case 'L': return pv <= L.L;
      case 'LL': return pv <= L.LL;
      case '>=': return pv >= (c.value ?? 0);
      case '>': return pv > (c.value ?? 0);
      case '<=': return pv <= (c.value ?? 0);
      case '<': return pv < (c.value ?? 0);
    }
    return false;
  }
  if (d.kind === 'switch') return c.kind === 'inactive' ? !sw[c.tag] : !!sw[c.tag];
  if (d.kind === 'motor') return c.kind === 'running' ? !!s.m[c.tag]?.run : c.kind === 'stopped' ? !s.m[c.tag]?.run : false;
  if (d.kind === 'onoff_valve') {
    const p = s.v[c.tag]?.pos ?? 0;
    return c.kind === 'open' ? p >= 1 : c.kind === 'closed' ? p <= 0 : !!s.v[c.tag]?.fault;
  }
  return false;
}

function step(prev: Sim, eng: Engineering, dev: Record<string, Device>, dt: number): Sim {
  const s: Sim = structuredClone(prev);
  s.t += dt;
  const devices = eng.model.devices;

  // switches follow the level of their equipment
  const sw: Record<string, boolean> = {};
  for (const d of devices.filter((x) => x.kind === 'switch')) {
    const lvl = devices.find((x) => x.kind === 'transmitter' && isLevel(x) && x.equipment === d.equipment);
    const p = lvl ? (s.pv[lvl.tag] - (lvl.lo ?? 0)) / ((lvl.hi ?? 100) - (lvl.lo ?? 0)) : 0;
    sw[d.tag] = /L$|LSL/.test(d.fn) ? p < 0.1 : p > 0.9;
  }

  // ---- interlocks (latched until RESET)
  for (const k of Object.keys(s.v)) s.v[k].ilk = s.estop;
  for (const k of Object.keys(s.m)) s.m[k].ilk = s.estop;
  for (const il of eng.logic.interlocks.filter((i) => i.approved)) {
    if (il.causes.some((c) => causeTrue(s, dev, c, sw))) s.latched[il.id] = true;
    if (!s.latched[il.id]) continue;
    for (const e of il.effects) {
      if (e.action === 'abort' && e.sequence && s.seq[e.sequence]) s.seq[e.sequence].step = -1;
      if (!e.tag) continue;
      if (s.v[e.tag] && e.action === 'close') s.v[e.tag].ilk = true;
      if (s.m[e.tag] && e.action === 'stop') s.m[e.tag].ilk = true;
    }
  }

  // ---- sequences
  for (const q of eng.logic.sequences.filter((x) => x.approved)) {
    const r = s.seq[q.name];
    if (!r || r.step < 0) continue;
    if (!s.auto || s.estop) {
      r.step = -1;
      continue;
    }
    const st = q.steps[r.step];
    for (const a of st.actions) {
      if (a.action === 'setpoint') s.sp[a.tag] = a.value ?? s.sp[a.tag];
      else if (s.v[a.tag]) s.v[a.tag].req = a.action === 'open';
      else if (s.m[a.tag]) s.m[a.tag].req = a.action === 'start';
    }
    r.t += dt;
    const tr = st.transition;
    const done =
      tr.type === 'timer'
        ? r.t >= (tr.seconds ?? 20)
        : tr.type === 'condition'
          ? causeTrue(s, dev, { tag: tr.tag, kind: tr.kind || '', value: tr.value ?? spValue(dev[tr.tag || ''], tr.kind) }, sw)
          : r.next;
    if (done) {
      r.next = false;
      r.t = 0;
      r.step = r.step + 1 < q.steps.length ? r.step + 1 : -1;
      if (r.step < 0) for (const x of q.steps.flatMap((y) => y.actions)) {
        if (s.v[x.tag]) s.v[x.tag].req = false;
        if (s.m[x.tag]) s.m[x.tag].req = false;
      }
    }
  }

  // ---- loops (PI) and actuators
  for (const lp of eng.logic.loops) {
    const d = dev[lp.pv];
    if (!d) continue;
    const span = (d.hi ?? 100) - (d.lo ?? 0) || 1;
    let e = (s.sp[lp.id] - s.pv[lp.pv]) / span;
    if (lp.direct) e = -e;
    const active = s.auto && !s.v[lp.cv]?.ilk;
    if (active) s.integ[lp.id] = Math.min(1, Math.max(-1, s.integ[lp.id] + (e * dt) / Math.max(lp.ti, 1)));
    s.out[lp.id] = active ? Math.min(1, Math.max(0, lp.kp * (e + s.integ[lp.id]) * 1.5)) : s.v[lp.cv]?.man ? 1 : 0;
    if (s.v[lp.cv]) s.v[lp.cv].req = s.out[lp.id] > 0.001;
  }
  for (const [tag, v] of Object.entries(s.v)) {
    const loop = eng.logic.loops.find((l) => l.cv === tag);
    const target = v.ilk ? 0 : loop ? (s.auto ? s.out[loop.id] : v.man ? 1 : 0) : (s.auto ? v.req : v.man) ? 1 : 0;
    const rate = dt / 3; // 3 s travel
    v.pos = v.pos < target ? Math.min(target, v.pos + rate) : Math.max(target, v.pos - rate);
  }
  for (const m of Object.values(s.m)) m.run = !m.ilk && (s.auto ? m.req : m.man);

  // ---- process
  for (const d of devices.filter((x) => x.kind === 'transmitter')) {
    const lo = d.lo ?? 0,
      hi = d.hi ?? 100,
      span = hi - lo || 1;
    const loop = eng.logic.loops.find((l) => l.pv === d.tag);
    let pv = s.pv[d.tag];
    if (loop) {
      const pos = s.v[loop.cv]?.pos ?? 0;
      const target = loop.direct ? hi - span * (0.1 + 0.85 * pos) : lo + span * (0.1 + 0.85 * pos);
      pv += ((target - pv) * dt) / 25;
    } else if (isLevel(d)) {
      const inflow = Object.entries(s.v).filter(([t, v]) => dev[t]?.equipment === d.equipment && dev[t]?.kind === 'onoff_valve' && v.pos > 0.5).length;
      const outflow = Object.entries(s.m).filter(([t, m]) => m.run && dev[t]?.fn === 'PUMP').length > 0 ? 1 : 0;
      pv += span * (inflow * 0.012 - outflow * 0.015 - 0.0005) * dt;
    } else {
      pv += ((lo + span * 0.35 - pv) * dt) / 40;
    }
    pv += span * 0.002 * (Math.random() - 0.5) * Math.sqrt(dt);
    s.pv[d.tag] = Math.min(hi, Math.max(lo, pv));
  }
  return s;
}

function fmt(v: number, span: number) {
  return span >= 100 ? v.toFixed(1) : v.toFixed(2);
}

export const Simulator: React.FC<{
  drawingId: string;
  screenId: string;
  objects: ScreenObject[];
  W: number;
  H: number;
}> = ({ drawingId, screenId, objects, W, H }) => {
  const [eng, setEng] = useState<Engineering | null>(null);
  const [sim, setSim] = useState<Sim | null>(null);
  const [speed, setSpeed] = useState(1);
  const [seqName, setSeqName] = useState<string>();
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    api.engineering(drawingId).then((e) => {
      setEng(e);
      setSim(initial(e));
      setSeqName(e.logic.sequences.find((q) => q.approved)?.name);
    });
  }, [drawingId]);

  const dev = useMemo(() => Object.fromEntries((eng?.model.devices ?? []).map((d) => [d.tag, d])), [eng]);
  const byLabel = useMemo(() => Object.fromEntries((eng?.model.devices ?? []).map((d) => [d.label, d])), [eng]);

  useEffect(() => {
    if (!eng) return;
    const h = setInterval(() => setSim((s) => (s ? step(s, eng, dev, 0.25 * speedRef.current) : s)), 250);
    return () => clearInterval(h);
  }, [eng, dev]);

  if (!eng || !sim) return null;
  const set = (fn: (s: Sim) => void) =>
    setSim((s) => {
      if (!s) return s;
      const n = structuredClone(s);
      fn(n);
      return n;
    });

  const agitators = new Map(eng.model.devices.filter((d) => d.kind === 'motor').map((d) => [d.equipment, d]));
  const activeAlarms: string[] = [];
  for (const d of eng.model.devices.filter((x) => x.kind === 'transmitter')) {
    const L = limits(d),
      pv = sim.pv[d.tag];
    const a = pv >= L.HH ? 'HH' : pv >= L.H ? 'H' : pv <= L.LL ? 'LL' : pv <= L.L ? 'L' : null;
    if (a && (d.alarms ?? []).includes(a)) activeAlarms.push(`${d.tag} ${a}`);
  }
  const tripped = Object.keys(sim.latched).filter((k) => sim.latched[k]);
  const sequences: Sequence[] = eng.logic.sequences.filter((q) => q.approved);
  const curSeq = sequences.find((q) => q.name === seqName);
  const run = curSeq ? sim.seq[curSeq.name] : undefined;

  return (
    <>
      <svg className={styles.overlay} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        {objects.map((o) => {
          const d = o.label ? byLabel[o.label] : undefined;
          if (o.kind === 'valve' && d && sim.v[d.tag]) {
            const v = sim.v[d.tag];
            const c = v.ilk ? '#f59e0b' : v.pos >= 0.99 ? '#22c55e' : v.pos <= 0.01 ? '#ef4444' : '#eab308';
            return (
              <g
                key={o.id}
                style={{ cursor: sim.auto ? 'not-allowed' : 'pointer' }}
                onClick={() => !sim.auto && set((n) => void (n.v[d.tag].man = !n.v[d.tag].man))}
              >
                <rect x={o.x - 2} y={o.y - 2} width={o.width + 4} height={o.height + 4} rx={4} fill={c} fillOpacity={0.55} stroke={c} strokeWidth={2} />
                {d.kind === 'control_valve' && (
                  <text x={o.x + o.width / 2} y={o.y - 6} textAnchor="middle" fontSize={13} fontWeight={700} fill="#111">
                    {Math.round(v.pos * 100)}%
                  </text>
                )}
                <title>{`${d.tag} – ${v.ilk ? 'INTERLOCKED' : v.pos >= 0.99 ? 'open' : v.pos <= 0.01 ? 'closed' : 'moving'}${sim.auto ? '' : ' · click to operate'}`}</title>
              </g>
            );
          }
          if (o.kind === 'display' && d && sim.pv[d.tag] !== undefined) {
            const L = limits(d),
              pv = sim.pv[d.tag];
            const bad = pv >= L.H || pv <= L.L;
            return (
              <g key={o.id} pointerEvents="none">
                <rect x={o.x} y={o.y} width={o.width} height={o.height} fill={bad ? '#fee2e2' : '#ffffff'} stroke={bad ? '#dc2626' : '#2563eb'} strokeWidth={2} rx={2} />
                <text x={o.x + o.width / 2} y={o.y + o.height / 2 + 5} textAnchor="middle" fontSize={Math.min(16, o.height * 0.55)} fontWeight={700} fill={bad ? '#b91c1c' : '#111'}>
                  {fmt(pv, (d.hi ?? 100) - (d.lo ?? 0))} {d.unit}
                </text>
              </g>
            );
          }
          if (o.kind === 'equipment' && o.label && agitators.get(o.label)) {
            const m = agitators.get(o.label)!;
            const st = sim.m[m.tag];
            return (
              <g key={o.id} style={{ cursor: sim.auto ? 'default' : 'pointer' }} onClick={() => !sim.auto && set((n) => void (n.m[m.tag].man = !n.m[m.tag].man))}>
                <circle cx={o.x + o.width - 14} cy={o.y + 14} r={10} fill={st?.ilk ? '#f59e0b' : st?.run ? '#22c55e' : '#9ca3af'} stroke="#fff" strokeWidth={2} />
                <title>{`${m.label}: ${st?.run ? 'running' : 'stopped'}${sim.auto ? '' : ' · click to start/stop'}`}</title>
              </g>
            );
          }
          return null;
        })}
      </svg>

      <div className={styles.simPanel}>
        <div className={styles.simRow}>
          <b>SIMULATION</b>
          <span className={styles.muted}>t = {Math.floor(sim.t / 60)}:{String(Math.floor(sim.t % 60)).padStart(2, '0')}</span>
          <div style={{ flex: 1 }} />
          <Segmented size="small" value={speed} onChange={(v) => setSpeed(Number(v))} options={[{ label: '1×', value: 1 }, { label: '10×', value: 10 }, { label: '60×', value: 60 }]} />
        </div>
        <div className={styles.simRow}>
          <Segmented
            size="small"
            value={sim.auto ? 'AUTO' : 'MANUAL'}
            onChange={(v) => set((n) => void (n.auto = v === 'AUTO'))}
            options={['MANUAL', 'AUTO']}
          />
          <Tooltip title="Reset latched interlocks">
            <Button size="small" icon={<RotateCcw size={13} />} onClick={() => set((n) => void (n.latched = {}))}>
              Reset
            </Button>
          </Tooltip>
          <Button
            size="small"
            danger
            type={sim.estop ? 'primary' : 'default'}
            icon={<OctagonX size={13} />}
            onClick={() => set((n) => void (n.estop = !n.estop))}
          >
            {sim.estop ? 'E-STOP active' : 'E-STOP'}
          </Button>
          <Button size="small" onClick={() => setSim(initial(eng))}>
            Restart
          </Button>
        </div>
        {sequences.length > 0 ? (
          <div className={styles.simRow}>
            <Select size="small" style={{ width: 150 }} value={seqName} onChange={setSeqName} options={sequences.map((q) => ({ value: q.name, label: q.name }))} />
            <Tooltip title={sim.auto ? 'Start the sequence' : 'Switch to AUTO first'}>
              <Button size="small" type="primary" icon={<Play size={13} />} disabled={!sim.auto || sim.estop || !curSeq || (run?.step ?? -1) >= 0}
                onClick={() => curSeq && set((n) => void (n.seq[curSeq.name] = { step: 0, t: 0, next: false }))} />
            </Tooltip>
            <Tooltip title="Operator confirm / next step">
              <Button size="small" icon={<SkipForward size={13} />} disabled={(run?.step ?? -1) < 0}
                onClick={() => curSeq && set((n) => void (n.seq[curSeq.name].next = true))} />
            </Tooltip>
            <Button size="small" icon={<Square size={13} />} disabled={(run?.step ?? -1) < 0}
              onClick={() => curSeq && set((n) => void (n.seq[curSeq.name].step = -1))} />
          </div>
        ) : (
          <div className={styles.muted}>No approved sequences – draft them on the Engineering page.</div>
        )}
        {curSeq && run && run.step >= 0 && (
          <div className={styles.simStep}>
            Step {(run.step + 1) * 10}: <b>{curSeq.steps[run.step].name}</b>
            <span className={styles.muted}>
              {' '}
              · {curSeq.steps[run.step].transition.type === 'timer'
                ? `${Math.max(0, Math.ceil((curSeq.steps[run.step].transition.seconds ?? 20) - run.t))} s left`
                : curSeq.steps[run.step].transition.type === 'operator'
                  ? 'waiting for operator'
                  : `waiting for ${curSeq.steps[run.step].transition.tag} ${curSeq.steps[run.step].transition.kind} ${curSeq.steps[run.step].transition.value ?? ''}`}
            </span>
          </div>
        )}
        {eng.logic.loops.length > 0 && (
          <div className={styles.simRow} style={{ flexWrap: 'wrap' }}>
            {eng.logic.loops.map((lp) => (
              <Tag key={lp.id} color="blue">
                {lp.id} SP {sim.sp[lp.id]} · PV {sim.pv[lp.pv] !== undefined ? fmt(sim.pv[lp.pv], 100) : '–'} · OUT {Math.round(sim.out[lp.id] * 100)}%
              </Tag>
            ))}
          </div>
        )}
        {(activeAlarms.length > 0 || tripped.length > 0) && (
          <Space size={4} wrap>
            {tripped.map((t) => (
              <Tag key={t} color="orange">
                {t} tripped: {(eng.logic.interlocks.find((i: Interlock) => i.id === t)?.description || '').slice(0, 40)}
              </Tag>
            ))}
            {activeAlarms.map((a) => (
              <Tag key={a} color="red">
                {a}
              </Tag>
            ))}
          </Space>
        )}
      </div>
    </>
  );
};

export default Simulator;
