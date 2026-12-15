'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dropdown, Empty, Popconfirm, Progress, Spin, Tag, Tooltip } from 'antd';
import {
  ArrowLeft,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutTemplate,
  MoreHorizontal,
  RefreshCw,
  ScanSearch,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import PageHeader from '@/components/ui/page-header/PageHeader';
import { DarkButton, SubmitButton } from '@/components/ui/app-button/AppButton';
import { notify } from '@/lib/utils/notification';
import { api } from '@/lib/api';
import { ROUTES } from '@/constants/routes';
import type { Project } from './types';
import type { Drawing } from '@/features/review/types';
import styles from './Projects.module.css';

const STATUS: Record<Drawing['status'], { color: string; label: string }> = {
  queued: { color: 'default', label: 'Queued' },
  processing: { color: 'processing', label: 'Working' },
  ready: { color: 'success', label: 'Ready' },
  failed: { color: 'error', label: 'Failed' },
};

function FilePick({
  accept,
  icon,
  title,
  hint,
  file,
  onFile,
}: {
  accept: string;
  icon: React.ReactNode;
  title: string;
  hint: string;
  file: File | null;
  onFile: (f: File | null) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      className={`${styles.drop} ${over ? styles.dropActive : ''}`}
      onClick={() => ref.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      role="button"
      tabIndex={0}
    >
      <span className={styles.dropIcon}>{icon}</span>
      <div style={{ minWidth: 0 }}>
        <div className={styles.dropTitle}>{file ? file.name : title}</div>
        <div className={styles.dropHint}>{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · click to change` : hint}</div>
      </div>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          onFile(e.target.files?.[0] ?? null);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export const ProjectPage: React.FC<{ id: string }> = ({ id }) => {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [drawings, setDrawings] = useState<Drawing[] | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [mil, setMil] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    api.drawings(id).then(setDrawings).catch(() => setDrawings([]));
  }, [id]);

  useEffect(() => {
    api
      .project(id)
      .then(setProject)
      .catch((e) => notify.error('Project not found', { description: (e as Error).message }));
    load();
  }, [id, load]);

  // follow drawings that are still being processed
  const busy = (drawings ?? []).some((d) => d.status === 'queued' || d.status === 'processing');
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, [busy, load]);

  const upload = async () => {
    if (!pdf) return;
    setUploading(true);
    try {
      await api.uploadDrawing(id, pdf, mil);
      notify.success('Uploaded – PIDORA is reading the P&ID', {
        description: 'This takes a few seconds, or a few minutes when the text has to be read with OCR.',
      });
      setPdf(null);
      setMil(null);
      load();
    } catch (e) {
      notify.error('Upload failed', { description: (e as Error).message });
    } finally {
      setUploading(false);
    }
  };

  const openScreens = async (d: Drawing) => {
    const list = await api.screens(d.id);
    if (list.length) router.push(ROUTES.SCREENS.DESIGNER(list[0].id));
    else notify.warning('No screens for this drawing yet');
  };

  return (
    <div>
      <PageHeader
        overline={
          <a onClick={() => router.push(ROUTES.PROJECTS.LIST)} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <ArrowLeft size={13} /> PROJECTS
          </a>
        }
        title={project?.name ?? '…'}
        subtitle={
          project
            ? `${project.client || 'No client'} · target ${project.platform === 'wincc' ? 'WinCC' : 'Movicon'}${project.description ? ` · ${project.description}` : ''}`
            : undefined
        }
      />

      <div className={styles.upload}>
        <FilePick
          accept=".pdf"
          icon={<FileText size={30} />}
          title="P&ID (PDF)"
          hint="Drop the P&ID here or click to choose – required"
          file={pdf}
          onFile={setPdf}
        />
        <FilePick
          accept=".xlsx"
          icon={<FileSpreadsheet size={30} />}
          title="Master Instrument List (Excel)"
          hint="Optional – adds units, services and a cross-check"
          file={mil}
          onFile={setMil}
        />
        <SubmitButton
          className={styles.uploadBtn}
          icon={<UploadCloud size={18} />}
          disabled={!pdf}
          loading={uploading}
          onClick={upload}
        >
          Upload &amp; design
        </SubmitButton>
      </div>

      {drawings === null ? (
        <Spin />
      ) : drawings.length === 0 ? (
        <Empty description="No P&IDs yet – upload the first one above" />
      ) : (
        drawings.map((d) => {
          const s = d.summary;
          const st = STATUS[d.status];
          return (
            <div key={d.id} className={styles.drawingRow}>
              <div className={styles.drawingMain}>
                <div className={styles.drawingTitle}>{d.title || d.filename}</div>
                <div className={styles.drawingMeta}>
                  <Tag color={st.color}>{d.status === 'processing' && d.step ? d.step : st.label}</Tag>
                  {d.mil_filename && <span>MIL: {d.mil_filename}</span>}
                  {s && <span>{s.pages} page{s.pages > 1 ? 's' : ''}</span>}
                  {d.screen_count ? <span>{d.screen_count} screens</span> : null}
                  {d.status === 'failed' && <span style={{ color: 'var(--color-error)' }}>{d.error}</span>}
                </div>
                {(d.status === 'processing' || d.status === 'queued') && (
                  <Progress percent={99} status="active" showInfo={false} size="small" style={{ maxWidth: 360 }} />
                )}
              </div>
              {s && (
                <div className={styles.counts}>
                  <div className={styles.count}>
                    <b>{s.equipment}</b>
                    <span>equipment</span>
                  </div>
                  <div className={styles.count}>
                    <b>{s.valves}</b>
                    <span>valves</span>
                  </div>
                  <div className={styles.count}>
                    <b>{s.instruments}</b>
                    <span>instruments</span>
                  </div>
                  <div className={styles.count}>
                    <b>{s.streams}</b>
                    <span>streams</span>
                  </div>
                </div>
              )}
              <div className={styles.actions}>
                <Tooltip title="What PIDORA found on the P&ID">
                  <DarkButton
                    icon={<ScanSearch size={15} />}
                    disabled={d.status !== 'ready'}
                    onClick={() => router.push(ROUTES.DRAWINGS.REVIEW(d.id))}
                  >
                    Review
                  </DarkButton>
                </Tooltip>
                <Tooltip title="Tag / I/O / alarm lists, control loops, interlocks, sequences, PLC code">
                  <DarkButton
                    icon={<Cpu size={15} />}
                    disabled={d.status !== 'ready'}
                    onClick={() => router.push(ROUTES.DRAWINGS.ENGINEERING(d.id))}
                  >
                    Engineering
                  </DarkButton>
                </Tooltip>
                <SubmitButton
                  icon={<LayoutTemplate size={15} />}
                  disabled={d.status !== 'ready'}
                  onClick={() => openScreens(d)}
                >
                  Open screens
                </SubmitButton>
                <Dropdown
                  trigger={['click']}
                  disabled={d.status === 'processing'}
                  menu={{
                    items: [
                      { key: 'wincc', icon: <Download size={14} />, label: <a href={api.exportUrl(d.id, 'wincc')}>WinCC package</a>, disabled: d.status !== 'ready' },
                      { key: 'movicon', icon: <Download size={14} />, label: <a href={api.exportUrl(d.id, 'movicon')}>Movicon package</a>, disabled: d.status !== 'ready' },
                      { type: 'divider' },
                      {
                        key: 'regen',
                        icon: <RefreshCw size={14} />,
                        label: 'Read again & regenerate',
                        onClick: () => api.regenerate(d.id).then(load),
                      },
                      {
                        key: 'del',
                        danger: true,
                        icon: <Trash2 size={14} />,
                        label: (
                          <Popconfirm
                            title="Delete this P&ID and its screens?"
                            onConfirm={() => api.deleteDrawing(d.id).then(load)}
                            okButtonProps={{ danger: true }}
                          >
                            <span>Delete</span>
                          </Popconfirm>
                        ),
                      },
                    ],
                  }}
                >
                  <DarkButton icon={<MoreHorizontal size={16} />} />
                </Dropdown>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default ProjectPage;
