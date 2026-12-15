'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Empty, Spin } from 'antd';
import { FolderOpen } from 'lucide-react';
import PageHeader from '@/components/ui/page-header/PageHeader';
import { SubmitButton } from '@/components/ui/app-button/AppButton';
import { notify } from '@/lib/utils/notification';
import { API_URL } from '@/lib/api';
import styles from './Tools.module.css';

/** Open any .movscr (a generated one, or one made by hand in Movicon) and see it as Movicon draws it. */
export const MoviconViewerPage: React.FC = () => {
  const [url, setUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const open = async (f: File) => {
    setBusy(true);
    const fd = new FormData();
    fd.append('file', f);
    try {
      const r = await fetch(`${API_URL}/api/movscr/render`, { method: 'POST', body: fd });
      if (!r.ok) throw new Error((await r.json()).detail);
      const svg = await r.blob();
      setUrl(URL.createObjectURL(svg));
      setName(f.name);
    } catch (e) {
      notify.error('Could not open this file', { description: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        overline="TOOLS"
        title="Movicon viewer"
        subtitle={name || 'Open a .movscr file to see it as Movicon shows it – handy to compare a generated screen with a hand-made one.'}
        actions={
          <SubmitButton icon={<FolderOpen size={16} />} loading={busy} onClick={() => file.current?.click()}>
            Open .movscr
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
          if (f) open(f);
          e.target.value = '';
        }}
      />
      {busy ? (
        <Spin />
      ) : url ? (
        <div className={styles.viewer}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={name} />
        </div>
      ) : (
        <Empty description="No file open" />
      )}
    </div>
  );
};

export default MoviconViewerPage;
