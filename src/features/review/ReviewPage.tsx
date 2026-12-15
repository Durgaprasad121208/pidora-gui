'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Collapse, Empty, Segmented, Spin, Switch, Tag } from 'antd';
import { ArrowLeft, LayoutTemplate } from 'lucide-react';
import PageHeader from '@/components/ui/page-header/PageHeader';
import { SubmitButton } from '@/components/ui/app-button/AppButton';
import { api } from '@/lib/api';
import { ROUTES } from '@/constants/routes';
import type { BBox, Drawing, DrawingItems } from './types';
import styles from './Review.module.css';

const COLORS = { equipment: '#16a34a', valve: '#dc2626', instrument: '#f59e0b' };

export const ReviewPage: React.FC<{ id: string }> = ({ id }) => {
  const router = useRouter();
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const [items, setItems] = useState<DrawingItems | null>(null);
  const [page, setPage] = useState(1);
  const [show, setShow] = useState(true);
  const [focus, setFocus] = useState<string | null>(null);

  useEffect(() => {
    api.drawing(id).then(setDrawing).catch(() => undefined);
    api.drawingItems(id).then(setItems).catch(() => undefined);
  }, [id]);

  const pg = items?.pages.find((p) => p.index === page);
  const boxes = useMemo(() => {
    if (!items) return [];
    const out: { key: string; label: string; b: BBox; color: string }[] = [];
    items.equipment.filter((e) => e.page === page).forEach((e, i) => out.push({ key: `e${i}`, label: e.tag, b: e.bbox, color: COLORS.equipment }));
    items.tags
      .filter((t) => t.page === page)
      .forEach((t, i) => out.push({ key: `t${i}`, label: t.tag, b: t.bbox, color: t.valve ? COLORS.valve : COLORS.instrument }));
    return out;
  }, [items, page]);

  const openScreens = async () => {
    const list = await api.screens(id);
    if (list.length) router.push(ROUTES.SCREENS.DESIGNER(list[Math.min(page - 1, list.length - 1)].id));
  };

  if (!drawing || !items) return <Spin />;
  const s = drawing.summary;
  const pageTags = items.tags.filter((t) => t.page === page);
  const groups: [string, { label: string; valve?: boolean }[], string][] = [
    ['Equipment', items.equipment.filter((e) => e.page === page).map((e) => ({ label: `${e.tag} · ${e.type}` })), COLORS.equipment],
    ['Valves', pageTags.filter((t) => t.valve).map((t) => ({ label: t.tag })), COLORS.valve],
    ['Instruments', pageTags.filter((t) => !t.valve).map((t) => ({ label: t.tag })), COLORS.instrument],
  ];
  const mc = drawing.mil_check;

  return (
    <div>
      <PageHeader
        overline={
          <a onClick={() => router.push(ROUTES.PROJECTS.DETAIL(drawing.project_id))} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <ArrowLeft size={13} /> PROJECT
          </a>
        }
        title={drawing.title || drawing.filename}
        subtitle="What PIDORA read on the P&ID. Green = equipment, red = valves, orange = instruments."
        actions={
          <SubmitButton icon={<LayoutTemplate size={15} />} onClick={openScreens}>
            Open screens
          </SubmitButton>
        }
      />
      <div className={styles.layout}>
        <div>
          <div className={styles.bar}>
            {items.pages.length > 1 && (
              <Segmented
                value={page}
                onChange={(v) => setPage(Number(v))}
                options={items.pages.map((p) => ({ label: `Page ${p.index}`, value: p.index }))}
              />
            )}
            <Switch checked={show} onChange={setShow} /> <span className={styles.small}>Show what was found</span>
          </div>
          <div className={styles.sheet}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={api.pageUrl(id, page)} alt={`P&ID page ${page}`} />
            {show && pg && (
              <svg className={styles.overlay} viewBox={`0 0 ${pg.width} ${pg.height}`} preserveAspectRatio="none">
                {boxes.map((x) => (
                  <g key={x.key} opacity={focus && focus !== x.label ? 0.25 : 1}>
                    <rect
                      x={x.b.x - 1}
                      y={x.b.y - 1}
                      width={x.b.w + 2}
                      height={x.b.h + 2}
                      fill={`${x.color}22`}
                      stroke={x.color}
                      strokeWidth={focus === x.label ? 1.6 : 0.8}
                    >
                      <title>{x.label}</title>
                    </rect>
                  </g>
                ))}
              </svg>
            )}
          </div>
        </div>

        <div className={styles.side}>
          {s && (
            <Card size="small" title="Found on this P&ID">
              <div className={styles.chips}>
                <Tag color="green">{s.equipment} equipment</Tag>
                <Tag color="red">{s.valves} valves</Tag>
                <Tag color="orange">{s.instruments} instruments</Tag>
                <Tag color="blue">{s.streams} streams</Tag>
              </div>
            </Card>
          )}
          <Card size="small" title={`Page ${page}`}>
            <Collapse
              ghost
              size="small"
              defaultActiveKey={['Equipment', 'Valves', 'Instruments']}
              items={groups.map(([name, list, color]) => ({
                key: name,
                label: `${name} (${list.length})`,
                children: list.length ? (
                  <div className={styles.chips}>
                    {list.map((l) => {
                      const key = l.label.split(' · ')[0];
                      return (
                        <Tag
                          key={l.label}
                          className={styles.chip}
                          color={focus === key ? color : undefined}
                          onMouseEnter={() => setFocus(key)}
                          onMouseLeave={() => setFocus(null)}
                        >
                          {l.label}
                        </Tag>
                      );
                    })}
                  </div>
                ) : (
                  <span className={styles.small}>None</span>
                ),
              }))}
            />
          </Card>
          {s && s.legend.length > 0 && (
            <Card size="small" title="Check against the drawing's legend">
              {s.legend.map((c) => (
                <div key={c.function} className={styles.check}>
                  <span>{c.function}</span>
                  <span>
                    {c.found} found {c.legend !== null ? `/ ${c.legend} in legend ` : ''}
                    {c.legend !== null && (c.found === c.legend ? <Tag color="green">OK</Tag> : <Tag color="orange">check</Tag>)}
                  </span>
                </div>
              ))}
            </Card>
          )}
          {mc && (
            <Card size="small" title={`Check against the MIL (${drawing.mil_filename})`}>
              {mc.error ? (
                <span style={{ color: 'var(--color-error)' }}>{mc.error}</span>
              ) : (
                <>
                  <div className={styles.small}>Compared: {mc.compared_sections?.join(', ')}</div>
                  <p>
                    <Tag color="green">{mc.matched?.length} on both</Tag>
                    <Tag color="orange">{mc.mil_only?.length} only in MIL</Tag>
                    <Tag color="blue">{mc.pid_only?.length} only on P&amp;ID</Tag>
                  </p>
                  {!!mc.mil_only?.length && (
                    <div className={styles.small}>Not found on the P&amp;ID: {mc.mil_only.join(', ')}</div>
                  )}
                </>
              )}
            </Card>
          )}
          {!s && <Empty />}
        </div>
      </div>
    </div>
  );
};

export default ReviewPage;
