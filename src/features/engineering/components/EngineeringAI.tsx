'use client';

/** AI assistant of the Engineering page: plain-language changes to the logic; the code is regenerated from it. */
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Input, Tag } from 'antd';
import { FloatingDrawer } from '@/components/ui';
import { CheckCircle2, CornerDownLeft, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import styles from '../Engineering.module.css';

interface Msg {
  role: 'user' | 'ai';
  text: string;
  changed?: string[];
  unmapped?: string[];
  questions?: string[];
  error?: boolean;
}

const STARTERS = [
  'Add an interlock: if APT-01 reaches HH, close XV-13 and abort the pressure leak test',
  'Add a 30 second purge step with XV-01 open at the start of the first operation',
  'Make all valves healthy and all instruments healthy the permissives for every operation',
  'Change the range of TT-01 to 0–250 °C with HH 240 and H 220',
];

export const EngineeringAI: React.FC<{ open: boolean; drawingId: string; onClose: () => void; onChanged: () => void }> = ({
  open,
  drawingId,
  onClose,
  onChanged,
}) => {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [suggest, setSuggest] = useState<string[]>(STARTERS);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, busy]);

  const send = async (m: string) => {
    const q = m.trim();
    if (!q || busy) return;
    const history = msgs.map((x) => ({ role: x.role === 'ai' ? 'assistant' : 'user', text: x.text }));
    setMsgs((x) => [...x, { role: 'user', text: q }]);
    setText('');
    setBusy(true);
    try {
      const r = await api.engineeringAi(drawingId, q, history);
      setMsgs((x) => [...x, { role: 'ai', text: r.reply, changed: r.changed, unmapped: r.unmapped, questions: r.questions }]);
      setSuggest(r.questions.length ? r.questions : r.suggestions.length ? r.suggestions : STARTERS);
      if (r.changed.length) onChanged();
    } catch (e) {
      setMsgs((x) => [...x, { role: 'ai', text: (e as Error).message, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <FloatingDrawer
      open={open}
      onClose={onClose}
      size={460}
      mask={false}
      title={
        <span className={styles.tab}>
          <Sparkles size={16} color="#7c3aed" /> PIDORA AI – control logic
        </span>
      }
      styles={{ body: { display: 'flex', flexDirection: 'column', padding: 0 } }}
    >
      <div className={styles.aiList}>
        {msgs.length === 0 && (
          <Alert
            type="info"
            showIcon
            title="Ask for a change in plain words"
            description="Interlocks, operations and steps, set points, permissives, control loops, instrument ranges and alarm limits. The ladder, SCL / ST code, PLC package and lists are regenerated from the change."
          />
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? styles.aiUser : styles.aiBot}>
            <div className={m.error ? styles.aiError : undefined}>{m.text}</div>
            {!!m.changed?.length && (
              <div className={styles.aiChanged}>
                <CheckCircle2 size={13} color="#16a34a" /> Updated: {m.changed.join(' · ')} – code regenerated
              </div>
            )}
            {!!m.unmapped?.length && <div className={styles.aiWarn}>Not on this P&ID: {m.unmapped.join(' · ')}</div>}
          </div>
        ))}
        {busy && <div className={styles.aiBot}>Working on it…</div>}
        <div ref={end} />
      </div>
      <div className={styles.aiFoot}>
        <div className={styles.aiChips}>
          {suggest.map((s) => (
            <Tag key={s} className={styles.aiChip} onClick={() => (msgs.at(-1)?.questions?.includes(s) ? setText(s + ' ') : send(s))}>
              {s}
            </Tag>
          ))}
        </div>
        <div className={styles.aiInput}>
          <Input.TextArea
            autoSize={{ minRows: 1, maxRows: 5 }}
            value={text}
            placeholder="e.g. add an alarm when RLT-01 is below 10 %"
            onChange={(e) => setText(e.target.value)}
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
            disabled={busy}
          />
          <Button type="primary" icon={<CornerDownLeft size={15} />} loading={busy} onClick={() => send(text)} />
        </div>
      </div>
    </FloatingDrawer>
  );
};

export default EngineeringAI;
