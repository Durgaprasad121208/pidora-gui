'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Empty, Spin, Tag, Tooltip } from 'antd';
import { FloatingDrawer } from '@/components/ui';
import { CheckCircle2, Loader2, RefreshCw, Wand2 } from 'lucide-react';
import { api, apiUrl } from '@/lib/api';
import { notify } from '@/lib/utils/notification';
import type { AutoIconGroup, AutoIcons } from '../types';
import styles from '../Designer.module.css';

const STATE: Record<AutoIconGroup['state'], { color: string; text: string }> = {
  waiting: { color: 'default', text: 'waiting' },
  cropping: { color: 'processing', text: 'reading the P&ID' },
  drawing: { color: 'processing', text: 'AI is drawing…' },
  done: { color: 'success', text: 'on the screen' },
  reused: { color: 'purple', text: 'reused from this project' },
  failed: { color: 'error', text: 'failed' },
};

interface Props {
  open: boolean;
  drawingId: string;
  onClose: () => void;
  /** icons were put on the screens → reload */
  onApplied: () => void;
}

/** AI icons from the P&ID: one icon per equipment type, drawn from its own P&ID symbol. */
export const AutoIconsDrawer: React.FC<Props> = ({ open, drawingId, onClose, onApplied }) => {
  const [st, setSt] = useState<AutoIcons | null>(null);
  const [all, setAll] = useState(false);
  const [starting, setStarting] = useState(false);

  const load = useCallback(() => api.autoIcons(drawingId).then(setSt).catch(() => undefined), [drawingId]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  // follow the run; reload the screen whenever another type got its icon
  const running = st?.status === 'running';
  const finished = (st?.groups ?? []).filter((g) => g.state === 'done' || g.state === 'reused').length;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, [running, load]);
  useEffect(() => {
    if (finished) onApplied();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const start = async (redraw: boolean) => {
    setStarting(true);
    try {
      setSt(await api.startAutoIcons(drawingId, all, redraw));
    } catch (e) {
      notify.error('Could not start', { description: (e as Error).message });
    } finally {
      setStarting(false);
    }
  };

  const choose = async (g: AutoIconGroup, icon: string) => {
    setSt((s) => (s ? { ...s, groups: s.groups.map((x) => (x.code === g.code ? { ...x, chosen: icon } : x)) } : s));
    try {
      const r = await api.chooseAutoIcon(drawingId, g.code, icon);
      notify.success(`${g.code}: icon changed on ${r.changed} item${r.changed === 1 ? '' : 's'}`);
      onApplied();
    } catch (e) {
      notify.error('Could not change the icon', { description: (e as Error).message });
    }
  };

  const groups = st?.groups ?? [];

  return (
    <FloatingDrawer
      open={open}
      onClose={onClose}
      size={640}
      title={
        <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <Wand2 size={18} /> AI icons from the P&amp;ID
        </span>
      }
    >
      <div className={styles.autoIntro}>
        For equipment the icon library does not show well (columns, condensers, filter dryers …) the AI cuts the
        symbol out of this P&amp;ID and draws HMI icons of exactly that equipment. One icon per type – SR/HE-01 and
        SR/HE-02 share one – placed on every screen of this drawing and remembered for the project.
      </div>
      <div className={styles.autoBar}>
        <Checkbox checked={all} onChange={(e) => setAll(e.target.checked)} disabled={running}>
          All equipment (also vessels, receivers, pumps, reactor)
        </Checkbox>
        <div style={{ flex: 1 }} />
        {groups.length > 0 && !running && (
          <Tooltip title="Draw new options even for types this project already has">
            <Button icon={<RefreshCw size={14} />} onClick={() => start(true)} loading={starting}>
              Draw again
            </Button>
          </Tooltip>
        )}
        <Button type="primary" icon={<Wand2 size={15} />} onClick={() => start(false)} loading={starting || running}>
          {running ? 'Drawing…' : groups.length ? 'Run again' : 'Draw icons'}
        </Button>
      </div>
      {st?.status === 'failed' && <Alert type="error" showIcon title={st.error || 'Failed'} style={{ marginBottom: 12 }} />}
      {st === null ? (
        <Spin />
      ) : groups.length === 0 ? (
        <Empty
          description={
            st.status === 'done'
              ? 'No equipment of these types on this drawing – tick "All equipment" to draw icons for the rest.'
              : 'Click "Draw icons" to start (about 30–90 s per type, three at a time).'
          }
        />
      ) : (
        groups.map((g) => (
          <div key={g.code} className={styles.autoGroup}>
            <div className={styles.autoHead}>
              <b>{g.code}</b>
              <span className={styles.muted}>{g.labels.join(', ')}</span>
              <div style={{ flex: 1 }} />
              <Tag color={STATE[g.state].color} icon={g.state === 'drawing' || g.state === 'cropping' ? <Loader2 size={11} className={styles.spin} style={{ marginRight: 4 }} /> : undefined}>
                {STATE[g.state].text}
              </Tag>
            </div>
            <div className={styles.autoRow}>
              <div className={styles.autoCrop} title="On the P&ID">
                {g.crop ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={api.chatImageUrl(g.crop)} alt={`${g.code} on the P&ID`} />
                ) : (
                  <span className={styles.muted}>P&amp;ID</span>
                )}
                <div className={styles.autoCropLabel}>P&amp;ID</div>
              </div>
              <div className={styles.autoOpts}>
                {g.options.length
                  ? g.options.map((o) => (
                      <div
                        key={o.id}
                        className={`${styles.opt} ${g.chosen === o.id ? styles.optOn : ''}`}
                        onClick={() => g.chosen !== o.id && choose(g, o.id)}
                        title={o.label}
                      >
                        <div className={styles.optImg}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={apiUrl(o.preview)} alt={o.label} />
                        </div>
                        <div className={styles.optLabel}>
                          {g.chosen === o.id && <CheckCircle2 size={11} style={{ color: '#22c55e', marginRight: 3, verticalAlign: -1 }} />}
                          {o.label}
                        </div>
                      </div>
                    ))
                  : [0, 1, 2].map((k) => (
                      <div key={k} className={`${styles.opt} ${styles.optWait}`}>
                        <div className={styles.optImg}>{g.state === 'failed' ? '—' : <Loader2 size={18} className={styles.spin} />}</div>
                      </div>
                    ))}
              </div>
            </div>
            {g.error && <div className={styles.error}>{g.error}</div>}
          </div>
        ))
      )}
    </FloatingDrawer>
  );
};

export default AutoIconsDrawer;
