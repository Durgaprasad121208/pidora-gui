'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Button, Empty, Input, Popconfirm, Segmented, Spin, Tabs, Tag } from 'antd';
import { Paintbrush, Trash2, Upload } from 'lucide-react';
import PageHeader from '@/components/ui/page-header/PageHeader';
import { SubmitButton } from '@/components/ui/app-button/AppButton';
import { notify } from '@/lib/utils/notification';
import { API_URL, api, apiUrl } from '@/lib/api';
import styles from './Tools.module.css';

interface MovSym {
  key: string;
  label: string;
  builtin: boolean;
}
interface LibIcon {
  id: string;
  name: string;
  category: string;
  platform: string;
}

const get = async <T,>(p: string): Promise<T> => {
  const r = await fetch(apiUrl(p));
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  return r.json();
};

export const IconsPage: React.FC = () => {
  const [mov, setMov] = useState<MovSym[] | null>(null);
  const [lib, setLib] = useState<LibIcon[] | null>(null);
  const [q, setQ] = useState('');
  const [plat, setPlat] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const [gen, setGen] = useState<{ id: string; name: string; prompt: string }[] | null>(null);
  const [prompt, setPrompt] = useState('');
  const [drawing, setDrawing] = useState(false);
  const loadGen = () => api.generatedIcons().then(setGen).catch(() => setGen([]));
  useEffect(() => {
    loadGen();
  }, []);
  const draw = async () => {
    if (!prompt.trim()) return;
    setDrawing(true);
    try {
      const r = await api.generateIcons(prompt.trim(), 3);
      notify.success(`Drew ${r.length} icon${r.length === 1 ? '' : 's'}`);
      loadGen();
    } catch (e) {
      notify.error('Icon drawing failed', { description: (e as Error).message });
    } finally {
      setDrawing(false);
    }
  };

  const loadMov = () => get<MovSym[]>('/api/icons/movicon').then(setMov).catch(() => setMov([]));
  useEffect(() => {
    loadMov();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      get<LibIcon[]>(`/api/icons/search?q=${encodeURIComponent(q)}&platform=${plat}&limit=120`)
        .then(setLib)
        .catch(() => setLib([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, plat]);

  const importMovscr = async (f: File) => {
    const fd = new FormData();
    fd.append('file', f);
    try {
      const r = await fetch(`${API_URL}/api/icons/movicon/import`, { method: 'POST', body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.detail);
      notify.success(`Imported ${j.added.length} symbol(s)`, { description: j.added.join(', ') || 'No new named groups found' });
      loadMov();
    } catch (e) {
      notify.error('Import failed', { description: (e as Error).message });
    }
  };

  return (
    <div>
      <PageHeader
        overline="LIBRARY"
        title="Symbols & icons"
        subtitle="The Movicon symbols used on generated screens, and your WinCC / Movicon SVG library the AI picks from."
        actions={
          <SubmitButton icon={<Upload size={16} />} onClick={() => file.current?.click()}>
            Import symbols from .movscr
          </SubmitButton>
        }
      />
      <input
        ref={file}
        type="file"
        accept=".movscr"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importMovscr(f);
          e.target.value = '';
        }}
      />
      <Tabs
        items={[
          {
            key: 'mov',
            label: `Movicon screen symbols${mov ? ` (${mov.length})` : ''}`,
            children:
              mov === null ? (
                <Spin />
              ) : (
                <div className={styles.grid}>
                  {mov.map((s) => (
                    <div key={s.key} className={styles.tile}>
                      <div className={styles.img}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={apiUrl(`/api/icons/movicon/${s.key}.svg`)} alt={s.label} loading="lazy" />
                      </div>
                      <div className={styles.label}>{s.label}</div>
                      <div className={styles.sub}>{s.builtin ? <Tag>built-in</Tag> : <Tag color="purple">imported</Tag>}</div>
                    </div>
                  ))}
                </div>
              ),
          },
          {
            key: 'gen',
            label: `AI-drawn icons${gen ? ` (${gen.length})` : ''}`,
            children: (
              <>
                <div className={styles.bar}>
                  <Input
                    style={{ maxWidth: 560 }}
                    placeholder="Describe the icon: e.g. jacketed reactor with anchor agitator and top motor"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onPressEnter={draw}
                    disabled={drawing}
                  />
                  <SubmitButton icon={<Paintbrush size={16} />} loading={drawing} onClick={draw} disabled={!prompt.trim()}>
                    Draw 3 options
                  </SubmitButton>
                </div>
                {gen === null ? (
                  <Spin />
                ) : gen.length === 0 ? (
                  <Empty description="No AI-drawn icons yet – describe one above, or ask the AI designer on a screen" />
                ) : (
                  <div className={styles.grid}>
                    {gen.map((g) => (
                      <div key={g.id} className={styles.tile} title={g.prompt}>
                        <div className={styles.img}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={apiUrl(`/api/icons/gen/${g.id}.svg`)} alt={g.name} loading="lazy" />
                        </div>
                        <div className={styles.label}>{g.name}</div>
                        <Popconfirm title="Delete this icon?" onConfirm={() => api.deleteGeneratedIcon(g.id).then(loadGen)}>
                          <Button type="text" size="small" danger icon={<Trash2 size={13} />} />
                        </Popconfirm>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ),
          },
          {
            key: 'lib',
            label: 'SVG library',
            children: (
              <>
                <div className={styles.bar}>
                  <Input.Search placeholder="Search: tank, pump, reactor, valve…" allowClear style={{ maxWidth: 360 }} value={q} onChange={(e) => setQ(e.target.value)} />
                  <Segmented
                    value={plat}
                    onChange={(v) => setPlat(String(v))}
                    options={[
                      { label: 'All', value: '' },
                      { label: 'WinCC', value: 'wincc' },
                      { label: 'Movicon', value: 'movicon' },
                    ]}
                  />
                </div>
                {lib === null ? (
                  <Spin />
                ) : lib.length === 0 ? (
                  <Empty description="No icons found" />
                ) : (
                  <div className={styles.grid}>
                    {lib.map((e) => (
                      <div key={e.id} className={styles.tile} title={e.name}>
                        <div className={styles.img}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={apiUrl(`/api/icons/lib/${e.id}.svg`)} alt={e.name} loading="lazy" />
                        </div>
                        <div className={styles.label}>{e.name.replace(/_/g, ' ')}</div>
                        <div className={styles.sub}>
                          {e.platform} · {e.category}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ),
          },
        ]}
      />
    </div>
  );
};

export default IconsPage;
