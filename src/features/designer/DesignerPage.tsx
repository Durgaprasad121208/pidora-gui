'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { App, Button, ColorPicker, Divider, Dropdown, Input, Segmented, Select, Spin, Tag, Tooltip } from 'antd';
import {
  Activity,
  ArrowLeft,
  Cpu,
  Download,
  Eraser,
  History,
  ImagePlus,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  RotateCw,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import { notify } from '@/lib/utils/notification';
import { api } from '@/lib/api';
import { ROUTES } from '@/constants/routes';
import type { ScreenDoc, ScreenObject, ScreenVersion } from './types';
import type { Platform } from '@/features/projects/types';
import type { Drawing } from '@/features/review/types';
import AIPanel from './components/AIPanel';
import Simulator from './components/Simulator';
import AutoIconsDrawer from './components/AutoIconsDrawer';
import styles from './Designer.module.css';

type Drag = { ids: string[]; sx: number; sy: number; dx: number; dy: number; moved: boolean };

/** Fit a W×H box inside the wrapper element, keeping the aspect ratio. */
function useFit(el: HTMLDivElement | null, W: number, H: number) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth - 20;
      const ch = el.clientHeight - 20;
      const k = Math.max(0, Math.min(cw / W, ch / H));
      setSize({ w: W * k, h: H * k });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el, W, H]);
  return size;
}

export const DesignerPage: React.FC<{ id: string }> = ({ id }) => {
  const router = useRouter();
  const [doc, setDoc] = useState<ScreenDoc | null>(null);
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const [siblings, setSiblings] = useState<ScreenDoc[]>([]);
  const [platform, setPlatform] = useState<Platform>('movicon');
  const [sel, setSel] = useState<string[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [imgLoading, setImgLoading] = useState(true);
  const [flash, setFlash] = useState<string[]>([]);
  const [versions, setVersions] = useState<ScreenVersion[]>([]);
  const [wide, setWide] = useState(false);
  const [simOn, setSimOn] = useState(false);
  const [wrapEl, setWrapEl] = useState<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const shotRef = useRef<HTMLInputElement>(null);
  const [shotBusy, setShotBusy] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const { modal } = App.useApp();

  const fromScreenshot = async (f: File) => {
    if (!doc) return;
    setShotBusy(true);
    const key = 'shot';
    notify.info('Reading the screenshot and building the screen…', { key, duration: 0 });
    try {
      const r = await api.screenFromImage(doc.drawing_id, f);
      notify.success(`New screen "${r.name}" built from the screenshot`, { key });
      router.push(ROUTES.SCREENS.DESIGNER(r.id));
    } catch (e) {
      notify.error('Could not build a screen from this image', { key, description: (e as Error).message });
    } finally {
      setShotBusy(false);
    }
  };

  const data = doc?.data;
  const W = data?.width ?? 1920;
  const H = data?.height ?? 1080;
  const fit = useFit(wrapEl, W, H);

  const reload = useCallback(
    async (version?: number) => {
      const before = new Map((doc?.data?.objects ?? []).map((o) => [o.id, JSON.stringify(o)]));
      const d = await api.screen(id);
      setDoc(d);
      if (version !== undefined) {
        // highlight what changed
        const changed = (d.data?.objects ?? []).filter((o) => before.get(o.id) !== JSON.stringify(o)).map((o) => o.id);
        setFlash(changed);
        setTimeout(() => setFlash([]), 1700);
      }
    },
    [id, doc],
  );

  useEffect(() => {
    setSel([]);
    api
      .screen(id)
      .then((d) => {
        setDoc(d);
        api.drawing(d.drawing_id).then(setDrawing).catch(() => undefined);
        api.screens(d.drawing_id).then(setSiblings).catch(() => undefined);
        api
          .project(d.project_id)
          .then((p) => setPlatform(p.platform))
          .catch(() => undefined);
      })
      .catch((e) => notify.error('Screen not found', { description: (e as Error).message }));
  }, [id]);

  const objects = useMemo(() => data?.objects ?? [], [data]);
  const selected = useMemo(() => objects.filter((o) => sel.includes(o.id)), [objects, sel]);

  const run = useCallback(
    async (ops: unknown[], note: string) => {
      try {
        const r = await api.ops(id, ops, note);
        setDoc(r.screen);
      } catch (e) {
        notify.error('Change failed', { description: (e as Error).message });
      }
    },
    [id],
  );

  const undo = useCallback(async () => {
    try {
      const r = await api.undo(id);
      setDoc(r.screen);
      notify.info(`Undone: ${r.note || 'last change'}`);
    } catch (e) {
      notify.warning((e as Error).message);
    }
  }, [id]);

  const del = useCallback(() => {
    if (!sel.length) return;
    run([{ type: 'delete', ids: sel }], `Deleted ${sel.length} item(s)`);
    setSel([]);
  }, [sel, run]);

  // keyboard: Delete, Ctrl+Z, arrows
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, [contenteditable]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (sel.length) {
          e.preventDefault();
          del();
        }
      } else if (e.key === 'Escape') {
        setSel([]);
      } else if (sel.length && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const s = e.shiftKey ? 20 : 4;
        const dx = e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0;
        const dy = e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0;
        run([{ type: 'update', ids: sel, changes: { dx, dy } }], 'Nudged');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sel, undo, del, run]);

  const toScreen = (e: React.PointerEvent) => {
    const svg = svgRef.current!;
    const r = svg.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const onObjDown = (e: React.PointerEvent, o: ScreenObject) => {
    e.stopPropagation();
    let ids = sel;
    if (e.shiftKey || e.ctrlKey) {
      ids = sel.includes(o.id) ? sel.filter((s) => s !== o.id) : [...sel, o.id];
      setSel(ids);
      return;
    }
    if (!sel.includes(o.id)) {
      ids = [o.id];
      setSel(ids);
    }
    const p = toScreen(e);
    (e.target as Element).setPointerCapture(e.pointerId);
    setDrag({ ids, sx: p.x, sy: p.y, dx: 0, dy: 0, moved: false });
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = toScreen(e);
    const dx = p.x - drag.sx;
    const dy = p.y - drag.sy;
    setDrag({ ...drag, dx, dy, moved: drag.moved || Math.abs(dx) + Math.abs(dy) > 3 });
  };

  const onUp = () => {
    if (!drag) return;
    if (drag.moved) {
      run(
        [{ type: 'update', ids: drag.ids, changes: { dx: Math.round(drag.dx), dy: Math.round(drag.dy) } }],
        `Moved ${drag.ids.length} item(s)`,
      );
    }
    setDrag(null);
  };

  const loadVersions = () => api.versions(id).then(setVersions).catch(() => undefined);

  if (!doc || !data) return <Spin style={{ margin: 40 }} />;

  const one = selected.length === 1 ? selected[0] : null;
  const colorOf = (c: unknown) => (typeof c === 'string' ? c : (c as { toHexString: () => string }).toHexString());

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <Tooltip title="Back to the project">
          <Button
            type="text"
            icon={<ArrowLeft size={18} />}
            onClick={() => router.push(ROUTES.PROJECTS.DETAIL(doc.project_id))}
          />
        </Tooltip>
        <div className={styles.title} title={drawing?.title}>
          {drawing?.title || drawing?.filename || 'Screen'}
        </div>
        {siblings.length > 1 && (
          <Select
            value={id}
            style={{ minWidth: 220 }}
            onChange={(v) => router.push(ROUTES.SCREENS.DESIGNER(v))}
            options={siblings.map((s) => ({ value: s.id, label: s.name }))}
          />
        )}
        <Segmented<Platform>
          value={platform}
          onChange={(v) => {
            setImgLoading(true);
            setPlatform(v);
          }}
          options={[
            { label: 'Movicon view', value: 'movicon' },
            { label: 'WinCC view', value: 'wincc' },
          ]}
        />
        <Tag>v{doc.version}</Tag>
        <div className={styles.spacer} />
        <Tooltip title="Run the screen live: operate valves, run loops, interlocks and sequences">
          <Button type={simOn ? 'primary' : 'default'} danger={simOn} icon={<Activity size={16} />} onClick={() => setSimOn(!simOn)}>
            {simOn ? 'Stop simulation' : 'Simulate'}
          </Button>
        </Tooltip>
        <Tooltip title="Lists, control loops, interlocks, sequences and PLC code for this drawing">
          <Button icon={<Cpu size={16} />} onClick={() => router.push(ROUTES.DRAWINGS.ENGINEERING(doc.drawing_id))}>
            Engineering
          </Button>
        </Tooltip>
        <Tooltip title="Move every value box to free space – off pipes, valves, equipment and names">
          <Button icon={<Eraser size={16} />} onClick={() => run([{ type: 'tidy_layout' }], 'Clean up layout')}>
            Clean up
          </Button>
        </Tooltip>
        <Tooltip title="Let the AI draw icons for columns, condensers, dryers … from this P&ID">
          <Button icon={<Wand2 size={16} />} onClick={() => setAutoOpen(true)}>
            AI icons from P&amp;ID
          </Button>
        </Tooltip>
        <Tooltip title="Undo (Ctrl+Z)">
          <Button icon={<Undo2 size={16} />} onClick={undo} />
        </Tooltip>
        <Dropdown
          trigger={['click']}
          onOpenChange={(o) => o && loadVersions()}
          menu={{
            items: versions.length
              ? versions.map((v) => ({
                  key: v.version,
                  disabled: true,
                  label: (
                    <span>
                      <b>v{v.version}</b> · {v.source} · {v.note || '—'}
                    </span>
                  ),
                }))
              : [{ key: 'none', disabled: true, label: 'Loading…' }],
          }}
        >
          <Button icon={<History size={16} />}>History</Button>
        </Dropdown>
        <input
          ref={shotRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) fromScreenshot(f);
          }}
        />
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              {
                key: 'shot',
                icon: <ImagePlus size={14} />,
                label: 'New screen from a screenshot…',
                onClick: () => shotRef.current?.click(),
              },
              {
                key: 'del',
                danger: true,
                icon: <Trash2 size={14} />,
                label: 'Delete this screen',
                onClick: () =>
                  modal.confirm({
                    title: `Delete the screen "${doc.name}"?`,
                    okButtonProps: { danger: true },
                    onOk: async () => {
                      await api.deleteScreen(id);
                      const rest = siblings.filter((s) => s.id !== id);
                      router.push(rest.length ? ROUTES.SCREENS.DESIGNER(rest[0].id) : ROUTES.PROJECTS.DETAIL(doc.project_id));
                    },
                  }),
              },
            ],
          }}
        >
          <Button icon={<MoreHorizontal size={16} />} loading={shotBusy} />
        </Dropdown>
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'movscr', label: <a href={api.movscrUrl(id)}>This screen (.movscr)</a> },
              { key: 'mov', label: <a href={api.exportUrl(doc.drawing_id, 'movicon')}>Movicon package (all screens)</a> },
              { key: 'wcc', label: <a href={api.exportUrl(doc.drawing_id, 'wincc')}>WinCC package (all screens)</a> },
            ],
          }}
        >
          <Button type="primary" icon={<Download size={16} />}>
            Export
          </Button>
        </Dropdown>
        <Tooltip title={wide ? 'Show the AI' : 'Hide the AI'}>
          <Button icon={wide ? <Minimize2 size={16} /> : <Maximize2 size={16} />} onClick={() => setWide(!wide)} />
        </Tooltip>
      </div>

      <AutoIconsDrawer open={autoOpen} drawingId={doc.drawing_id} onClose={() => setAutoOpen(false)} onApplied={() => reload(0)} />
      <div className={styles.body} style={wide ? { gridTemplateColumns: '1fr' } : undefined}>
        <div className={styles.stage}>
          <div className={styles.canvasWrap} ref={setWrapEl}>
            <div className={styles.canvas} style={{ width: fit.w, height: fit.h, aspectRatio: 'auto' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={api.previewUrl(id, platform, doc.version)}
                alt={data.name}
                onLoad={() => setImgLoading(false)}
                onError={() => setImgLoading(false)}
              />
              {simOn && <Simulator drawingId={doc.drawing_id} screenId={id} objects={objects} W={W} H={H} />}
              <svg
                ref={svgRef}
                style={simOn ? { display: 'none' } : undefined}
                className={styles.overlay}
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                onPointerDown={() => setSel([])}
                onPointerMove={onMove}
                onPointerUp={onUp}
              >
                {objects.map((o) => {
                  const moving = drag?.moved && drag.ids.includes(o.id);
                  const x = o.x + (moving ? drag!.dx : 0);
                  const y = o.y + (moving ? drag!.dy : 0);
                  const isSel = sel.includes(o.id);
                  return (
                    <g key={o.id}>
                      {moving && (
                        <rect x={o.x} y={o.y} width={o.width} height={o.height} fill="none" stroke="#4080ff" strokeDasharray="4 4" opacity={0.5} />
                      )}
                      <rect
                        x={x - 3}
                        y={y - 3}
                        width={o.width + 6}
                        height={o.height + 6}
                        rx={4}
                        className={isSel ? styles.sel : styles.hit}
                        onPointerDown={(e) => onObjDown(e, o)}
                      >
                        <title>{`${o.label || o.symbol_id} · ${o.kind}${o.description ? ` · ${o.description}` : ''}`}</title>
                      </rect>
                      {flash.includes(o.id) && (
                        <rect x={x - 6} y={y - 6} width={o.width + 12} height={o.height + 12} rx={6} className={styles.flash} pointerEvents="none" />
                      )}
                    </g>
                  );
                })}
              </svg>
              {imgLoading && <Spin size="small" className={styles.loading} />}
            </div>
          </div>

          <div className={styles.inspector}>
            {selected.length === 0 ? (
              <>
                <span className={styles.muted}>Click an item to select · Shift-click for more · drag to move · arrows to nudge</span>
                <div className={styles.spacer} />
                <span className={styles.muted}>Pipes</span>
                <ColorPicker
                  size="small"
                  value={data.pipe_color}
                  onChangeComplete={(c) => run([{ type: 'screen', changes: { pipe_color: colorOf(c) } }], 'Pipe colour')}
                />
                <Segmented
                  size="small"
                  value={data.routing}
                  onChange={(v) => run([{ type: 'routing', routing: v }], `Pipes: ${v}`)}
                  options={[
                    { label: 'As drawn', value: 'drawing' },
                    { label: 'Simplified', value: 'clean' },
                  ]}
                />
              </>
            ) : (
              <>
                {one ? (
                  <>
                    <Tag color="blue">{one.symbol_id}</Tag>
                    <Input
                      key={`${one.id}-${doc.version}`}
                      size="small"
                      style={{ width: 170 }}
                      defaultValue={one.label ?? ''}
                      placeholder="Label"
                      onPressEnter={(e) => (e.target as HTMLInputElement).blur()}
                      onBlur={(e) =>
                        e.target.value !== (one.label ?? '') &&
                        run([{ type: 'update', ids: [one.id], changes: { label: e.target.value } }], 'Renamed')
                      }
                    />
                    {one.description && <span className={styles.muted}>{one.description}</span>}
                  </>
                ) : (
                  <Tag color="blue">{selected.length} selected</Tag>
                )}
                <Divider orientation="vertical" />
                <ColorPicker
                  size="small"
                  value={one?.color ?? undefined}
                  allowClear
                  onChangeComplete={(c) => run([{ type: 'update', ids: sel, changes: { color: colorOf(c) } }], 'Colour')}
                  onClear={() => run([{ type: 'update', ids: sel, changes: { color: null } }], 'Default colour')}
                />
                <Tooltip title="Smaller">
                  <Button size="small" onClick={() => run([{ type: 'update', ids: sel, changes: { scale: 0.9 } }], 'Smaller')}>
                    −
                  </Button>
                </Tooltip>
                <Tooltip title="Bigger">
                  <Button size="small" onClick={() => run([{ type: 'update', ids: sel, changes: { scale: 1.1 } }], 'Bigger')}>
                    +
                  </Button>
                </Tooltip>
                <Tooltip title="Rotate 90°">
                  <Button
                    size="small"
                    icon={<RotateCw size={14} />}
                    onClick={() =>
                      run(
                        selected.map((o) => ({ type: 'update', ids: [o.id], changes: { rotation: ((o.rotation || 0) + 90) % 360 } })),
                        'Rotated',
                      )
                    }
                  />
                </Tooltip>
                <div className={styles.spacer} />
                <Tooltip title="Delete (Del)">
                  <Button size="small" danger icon={<Trash2 size={14} />} onClick={del} />
                </Tooltip>
              </>
            )}
          </div>
        </div>

        {!wide && (
          <AIPanel
            screenId={id}
            platform={platform}
            selected={selected}
            onChanged={(v) => reload(v)}
            onScreenCreated={() => api.screens(doc.drawing_id).then(setSiblings).catch(() => undefined)}
            objects={objects}
          />
        )}
      </div>
    </div>
  );
};

export default DesignerPage;
