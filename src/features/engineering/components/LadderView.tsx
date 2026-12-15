'use client';

/** Ladder (LAD) networks as rungs – the same networks that go into TIA Portal as LAD blocks. */
import React, { useEffect, useState } from 'react';
import { Alert, Button, Empty, Segmented, Spin, Tag, Tooltip } from 'antd';
import { Download, FileCode2 } from 'lucide-react';
import { api } from '@/lib/api';
import styles from '../Engineering.module.css';

type Expr =
  | { t: 'c'; op: string; neg: boolean }
  | { t: 'cmp'; op: string; a: string; b: string | number }
  | { t: 'and' | 'or'; xs: Expr[] }
  | { t: 'true' };
type Out = { t: 'coil' | 's' | 'r'; op: string } | { t: 'ton' | 'box'; op: string; pt: string | number };
export interface LadderData {
  blocks: { name: string; networks: { title: string; expr: Expr; outs: Out[]; text: string }[] }[];
  notes: string[];
}

const CW = 118; // contact cell width
const RH = 64; // row height
const INK = '#1f2937';
const BLUE = '#1d4ed8';

interface Box {
  w: number;
  h: number;
  draw: (x: number, y: number, key: string) => React.ReactNode;
}

const label = (x: number, y: number, s: string, key: string) => (
  <text key={key} x={x} y={y} textAnchor="middle" fontSize={11} fill={BLUE} fontFamily="Consolas, monospace">
    {s.length > 22 ? `${s.slice(0, 21)}…` : s}
  </text>
);

function layout(e: Expr): Box {
  if (e.t === 'true') return { w: 20, h: RH, draw: (x, y, k) => <line key={k} x1={x} y1={y} x2={x + 20} y2={y} stroke={INK} /> };
  if (e.t === 'c') {
    return {
      w: CW,
      h: RH,
      draw: (x, y, k) => (
        <g key={k}>
          <line x1={x} y1={y} x2={x + CW / 2 - 7} y2={y} stroke={INK} />
          <line x1={x + CW / 2 - 7} y1={y - 12} x2={x + CW / 2 - 7} y2={y + 12} stroke={INK} strokeWidth={2} />
          <line x1={x + CW / 2 + 7} y1={y - 12} x2={x + CW / 2 + 7} y2={y + 12} stroke={INK} strokeWidth={2} />
          {e.neg && <line x1={x + CW / 2 - 7} y1={y + 12} x2={x + CW / 2 + 7} y2={y - 12} stroke={INK} strokeWidth={1.5} />}
          <line x1={x + CW / 2 + 7} y1={y} x2={x + CW} y2={y} stroke={INK} />
          {label(x + CW / 2, y - 18, e.op, `${k}l`)}
        </g>
      ),
    };
  }
  if (e.t === 'cmp') {
    const w = 130;
    return {
      w,
      h: RH + 14,
      draw: (x, y, k) => (
        <g key={k}>
          <line x1={x} y1={y} x2={x + 14} y2={y} stroke={INK} />
          <rect x={x + 14} y={y - 14} width={w - 28} height={40} fill="#fff" stroke={INK} />
          <text x={x + w / 2} y={y - 2} textAnchor="middle" fontSize={11} fontWeight={700}>
            {e.op} Real
          </text>
          <text x={x + w / 2} y={y + 10} textAnchor="middle" fontSize={9} fill={BLUE} fontFamily="Consolas, monospace">
            {String(e.a).slice(0, 20)}
          </text>
          <text x={x + w / 2} y={y + 21} textAnchor="middle" fontSize={9} fill={BLUE} fontFamily="Consolas, monospace">
            {String(e.b).slice(0, 20)}
          </text>
          <line x1={x + w - 14} y1={y} x2={x + w} y2={y} stroke={INK} />
        </g>
      ),
    };
  }
  const kids = e.xs.map(layout);
  if (e.t === 'and') {
    return {
      w: kids.reduce((a, b) => a + b.w, 0),
      h: Math.max(...kids.map((b) => b.h)),
      draw: (x, y, k) => {
        let cx = x;
        return (
          <g key={k}>
            {kids.map((b, i) => {
              const el = b.draw(cx, y, `${k}.${i}`);
              cx += b.w;
              return el;
            })}
          </g>
        );
      },
    };
  }
  // OR: branches below each other, joined left and right
  const w = Math.max(...kids.map((b) => b.w)) + 16;
  const h = kids.reduce((a, b) => a + b.h, 0);
  return {
    w,
    h,
    draw: (x, y, k) => {
      let cy = y;
      const ys: number[] = [];
      const els = kids.map((b, i) => {
        ys.push(cy);
        const el = (
          <g key={`${k}.${i}`}>
            <line x1={x} y1={cy} x2={x + 8} y2={cy} stroke={INK} />
            {b.draw(x + 8, cy, `${k}.${i}d`)}
            <line x1={x + 8 + b.w} y1={cy} x2={x + w} y2={cy} stroke={INK} />
          </g>
        );
        cy += b.h;
        return el;
      });
      return (
        <g key={k}>
          {els}
          <line x1={x} y1={y} x2={x} y2={ys[ys.length - 1]} stroke={INK} />
          <line x1={x + w} y1={y} x2={x + w} y2={ys[ys.length - 1]} stroke={INK} />
        </g>
      );
    },
  };
}

function Rung({ expr, outs }: { expr: Expr; outs: Out[] }) {
  const b = layout(expr);
  const y0 = 34;
  const ox = 14 + b.w + 30;
  const oh = outs.map((o) => (o.t === 'ton' || o.t === 'box' ? RH + 20 : RH));
  const H = Math.max(b.h, oh.reduce((a, c) => a + c, 0)) + 10;
  const W = ox + 200;
  let oy = y0;
  const ys: number[] = [];
  return (
    <svg width={W} height={H} style={{ display: 'block', maxWidth: '100%' }} viewBox={`0 0 ${W} ${H}`}>
      <line x1={12} y1={4} x2={12} y2={H - 4} stroke={INK} strokeWidth={3} />
      <line x1={12} y1={y0} x2={14} y2={y0} stroke={INK} />
      {b.draw(14, y0, 'e')}
      <line x1={14 + b.w} y1={y0} x2={ox} y2={y0} stroke={INK} />
      {outs.map((o, i) => {
        const y = oy;
        ys.push(y);
        oy += oh[i];
        if (o.t === 'ton' || o.t === 'box') {
          const head = o.t === 'ton' ? 'TON' : o.op;
          const l1 = o.t === 'ton' ? o.op : '';
          const l2 = o.t === 'ton' ? `PT ${typeof o.pt === 'number' ? `T#${o.pt}S` : o.pt}` : `→ ${o.pt}`;
          return (
            <g key={i}>
              <line x1={ox} y1={y} x2={ox + 20} y2={y} stroke={INK} />
              <rect x={ox + 20} y={y - 16} width={150} height={52} fill="#fff" stroke={INK} />
              <text x={ox + 95} y={y - 2} textAnchor="middle" fontSize={11} fontWeight={700}>
                {head}
              </text>
              <text x={ox + 95} y={y + 12} textAnchor="middle" fontSize={9} fill={BLUE} fontFamily="Consolas, monospace">
                {l1.slice(0, 24)}
              </text>
              <text x={ox + 95} y={y + 26} textAnchor="middle" fontSize={9} fill={BLUE} fontFamily="Consolas, monospace">
                {l2.slice(0, 26)}
              </text>
            </g>
          );
        }
        return (
          <g key={i}>
            <line x1={ox} y1={y} x2={ox + 60} y2={y} stroke={INK} />
            <path d={`M${ox + 66} ${y - 12} Q${ox + 58} ${y} ${ox + 66} ${y + 12}`} fill="none" stroke={INK} strokeWidth={2} />
            <path d={`M${ox + 80} ${y - 12} Q${ox + 88} ${y} ${ox + 80} ${y + 12}`} fill="none" stroke={INK} strokeWidth={2} />
            {o.t !== 'coil' && (
              <text x={ox + 73} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700}>
                {o.t.toUpperCase()}
              </text>
            )}
            {label(ox + 73, y - 18, o.op, `o${i}`)}
          </g>
        );
      })}
      {ys.length > 1 && <line x1={ox} y1={ys[0]} x2={ox} y2={ys[ys.length - 1]} stroke={INK} />}
    </svg>
  );
}

const BLOCK_LABEL: Record<string, string> = {
  LAD_Analog: 'Analog',
  LAD_Permissives: 'Permissives',
  LAD_Interlocks: 'Interlocks',
  LAD_Sequences: 'Sequences',
  LAD_Outputs: 'Outputs',
};

export const LadderView: React.FC<{ drawingId: string; version: string }> = ({ drawingId, version }) => {
  const [data, setData] = useState<LadderData | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [block, setBlock] = useState('LAD_Sequences');

  useEffect(() => {
    setData(null);
    api
      .ladder(drawingId)
      .then(setData)
      .catch((e) => setErr((e as Error).message));
  }, [drawingId, version]);

  if (err) return <Alert type="error" showIcon title={err} />;
  if (!data) return <Spin />;
  const b = data.blocks.find((x) => x.name === block) ?? data.blocks[0];
  return (
    <>
      <div className={styles.bar}>
        <Segmented
          value={b.name}
          onChange={(v) => setBlock(String(v))}
          options={data.blocks.map((x) => ({ value: x.name, label: `${BLOCK_LABEL[x.name] ?? x.name} (${x.networks.length})` }))}
        />
        <div style={{ flex: 1 }} />
        <Tooltip title={`${b.name}.xml – SimaticML for TIA Portal V19`}>
          <Button icon={<FileCode2 size={14} />} href={api.ladderBlockUrl(drawingId, b.name)}>
            This block (.xml)
          </Button>
        </Tooltip>
        <Tooltip title="Tags, DB_Logic, all LAD blocks and OB1 Main – import with the Version Control Interface (see README inside)">
          <Button type="primary" icon={<Download size={14} />} href={api.ladderZipUrl(drawingId)}>
            Ladder for TIA V19 (.zip)
          </Button>
        </Tooltip>
      </div>
      <div className={styles.muted} style={{ marginBottom: 10 }}>
        FC “{b.name}” · LAD block for TIA Portal V19 – import with Project tree › Version control interface (no Openness needed)
      </div>
      {data.notes.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 10 }} title={data.notes.join(' · ')} />}
      {b.networks.length === 0 ? (
        <Empty description="No networks in this block" />
      ) : (
        b.networks.map((n, i) => (
          <div key={i} className={styles.network}>
            <div className={styles.netHead}>
              <Tag>Network {i + 1}</Tag>
              <b>{n.title}</b>
            </div>
            <div className={styles.rung}>
              <Rung expr={n.expr} outs={n.outs} />
            </div>
          </div>
        ))
      )}
    </>
  );
};

export default LadderView;
