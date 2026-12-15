'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Popconfirm, Tooltip } from 'antd';
import {
  CheckCircle2,
  CornerDownLeft,
  Eraser,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Paintbrush,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { api, apiUrl, streamChat } from '@/lib/api';
import { ROUTES } from '@/constants/routes';
import type { ChatMessage, ScreenObject } from '../types';
import type { Platform } from '@/features/projects/types';
import type { IconOption } from '@/features/tools/types';
import styles from '../Designer.module.css';

/** 'Hand valve vertical (MV_V)' -> 'MV_V' when the text names a Movicon symbol. */
const SYMBOL_RE = /\b((?:XV|CV|MV)_[HV]|PUMP|VESSEL|RECEIVER|COLUMN|HEAT_EXCHANGER|RM|MFT)\b/;
const symbolKey = (text: string): string | null => SYMBOL_RE.exec(text)?.[1] ?? null;

const STARTERS = [
  'Make all valves green and the pipes dark blue',
  'Change the reactor icon',
  'Draw a new icon for the reactor: glass-lined reactor with anchor agitator',
  'Make the vessels 20% bigger',
  'Add a temperature display next to the reactor',
];

/** Shrink a picked / pasted image to at most 2000 px and return it as a data URL. */
async function toDataUrl(file: File | Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    const k = Math.min(1, 2000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.92);
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface Props {
  screenId: string;
  platform: Platform;
  selected: ScreenObject[];
  /** a change was applied → designer reloads the screen */
  onChanged: (version?: number) => void;
  /** a new screen was built (from a screenshot) → designer reloads its screen list */
  onScreenCreated?: (id: string) => void;
  /** every item on the screen (to ask where a new icon goes) */
  objects: ScreenObject[];
}

export const AIPanel: React.FC<Props> = ({ screenId, platform, selected, onChanged, onScreenCreated, objects }) => {
  const router = useRouter();
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [shots, setShots] = useState<string[]>([]); // data URLs waiting to be sent
  const [over, setOver] = useState(false);
  const [placing, setPlacing] = useState<Record<string, IconOption>>({}); // icon picked, asking where it goes
  const [adopted, setAdopted] = useState<Record<string, string>>({});
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [model, setModel] = useState('');
  useEffect(() => {
    api.health().then((h) => setModel(h.model)).catch(() => undefined);
  }, []);

  useEffect(() => {
    setMsgs([]);
    setPicked({});
    setShots([]);
    api.chatHistory(screenId).then(setMsgs).catch(() => setMsgs([]));
  }, [screenId]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs, busy]);

  const addFiles = async (files: FileList | File[] | null) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith('image/') || f.type === 'application/pdf');
    const urls = await Promise.all(
      list.slice(0, 3).map((f) =>
        f.type === 'application/pdf'
          ? new Promise<string>((ok, bad) => {
              const r = new FileReader();
              r.onload = () => ok(String(r.result));
              r.onerror = bad;
              r.readAsDataURL(f);
            })
          : toDataUrl(f),
      ),
    );
    setShots((s) => [...s, ...urls].slice(0, 3));
  };

  // edits the last (assistant, streaming) message
  const patchLast = (fn: (m: ChatMessage) => ChatMessage) =>
    setMsgs((cur) => {
      const copy = [...cur];
      copy[copy.length - 1] = fn(copy[copy.length - 1]);
      return copy;
    });

  const send = async (raw: string) => {
    const shown = raw.trim();
    const imgs = shots;
    if ((!shown && !imgs.length) || busy) return;
    // tell the AI what is selected on the screen, so "this" / "these" work
    const sel = selected.length
      ? `\n\n[Selected on the screen: ${selected.map((o) => `${o.label || o.symbol_id} (id ${o.id})`).join(', ')}]`
      : '';
    setText('');
    setShots([]);
    setBusy(true);
    setMsgs((m) => [
      ...m,
      { role: 'user', content: shown, images: imgs },
      { role: 'assistant', content: '', actions: [] },
    ]);
    const ctrl = new AbortController();
    abort.current = ctrl;
    await streamChat(
      screenId,
      (shown || (imgs.length ? 'Here is a screenshot.' : '')) + sel,
      platform,
      (e) => {
        switch (e.type) {
          case 'text':
            patchLast((m) => ({ ...m, status: undefined, content: m.content + e.delta }));
            break;
          case 'status':
            patchLast((m) => ({ ...m, status: e.message }));
            break;
          case 'action':
            patchLast((m) => ({ ...m, status: undefined, actions: [...(m.actions ?? []), e.summary], version: e.version }));
            onChanged(e.version);
            break;
          case 'suggestions':
            patchLast((m) => ({
              ...m,
              status: undefined,
              suggestions: { title: e.title, target_ids: e.target_ids, options: e.options as IconOption[] },
            }));
            break;
          case 'question':
            patchLast((m) => ({ ...m, status: undefined, question: { question: e.question, options: e.options } }));
            break;
          case 'screen_created':
            patchLast((m) => ({ ...m, status: undefined, screen: { screen_id: e.screen_id, name: e.name, summary: e.summary } }));
            onScreenCreated?.(e.screen_id);
            break;
          case 'error':
            patchLast((m) => ({ ...m, status: undefined, error: e.message }));
            break;
          case 'done':
            patchLast((m) => ({ ...m, status: undefined }));
            break;
        }
      },
      ctrl.signal,
      imgs,
    );
    setBusy(false);
    abort.current = null;
  };

  const addWithIcon = async (msgIndex: number, opt: IconOption) => {
    setPlacing((p) => {
      const n = { ...p };
      delete n[`${msgIndex}`];
      return n;
    });
    try {
      const r = await api.ops(
        screenId,
        [{ type: 'add', object: { kind: 'equipment', symbol_id: 'VESSEL', label: opt.label, x: 860, y: 400, width: 160, height: 220, icon: opt.id } }],
        `Added "${opt.label}" as a new item`,
        true,
      );
      setMsgs((m) => [...m, { role: 'assistant', content: 'Added in the middle of the screen – drag it where it belongs.', actions: [`Added "${opt.label}"`], version: r.version }]);
      onChanged(r.version);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', content: '', error: (e as Error).message }]);
    }
  };

  const adopt = async (fromId: string) => {
    try {
      const r = await api.adopt(screenId, fromId);
      setAdopted((a) => ({ ...a, [fromId]: 'done' }));
      setMsgs((m) => [...m, { role: 'assistant', content: '', actions: ['The new design is now on this screen (Undo brings the old one back)'], version: r.version }]);
      onChanged(r.version);
      onScreenCreated?.(screenId);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', content: '', error: (e as Error).message }]);
    }
  };

  const pickIcon = async (msgIndex: number, targetIds: string[], opt: IconOption) => {
    const key = `${msgIndex}`;
    setPicked((p) => ({ ...p, [key]: opt.id }));
    if (!targetIds.length) {
      if (selected.length) {
        targetIds = selected.map((o) => o.id); // what is selected on the screen gets it
      } else {
        setPlacing((p) => ({ ...p, [key]: opt })); // ask where it goes
        return;
      }
    }
    setPlacing((p) => {
      const n = { ...p };
      delete n[key];
      return n;
    });
    try {
      const r = await api.ops(
        screenId,
        [{ type: 'update', ids: targetIds, changes: { icon: opt.id } }],
        `Icon changed to ${opt.label}`,
        true,
      );
      setMsgs((m) => [...m, { role: 'assistant', content: '', actions: [`Icon changed to ${opt.label}`], version: r.version }]);
      onChanged(r.version);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', content: '', error: (e as Error).message }]);
    }
  };

  const clear = async () => {
    await api.clearChat(screenId).catch(() => undefined);
    setMsgs([]);
    setPicked({});
  };

  const last = msgs.length - 1;
  const imgSrc = (s: string) => (s.startsWith('data:') ? s : api.chatImageUrl(s));
  const stripSel = (t: string) => t.replace(/\n\n\[Selected on the screen:[\s\S]*\]$/, '');

  return (
    <div
      className={`${styles.ai} ${over ? styles.aiDrop : ''}`}
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.items).some((i) => i.type.startsWith('image/') || i.type === 'application/pdf')) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        addFiles(e.dataTransfer.files);
      }}
    >
      <div className={styles.aiHead}>
        <div className={styles.aiTitle}>
          <span className={styles.spark}>
            <Sparkles size={15} />
          </span>
          PIDORA AI designer
          {model && <span className={styles.modelTag}>{model.replace(/^gpt-/i, 'GPT-').replace(/-(astra|sol|terra|luna)$/i, (_, m: string) => ` ${m[0].toUpperCase()}${m.slice(1)}`)}</span>}
        </div>
        <Popconfirm title="Clear this conversation?" onConfirm={clear}>
          <Tooltip title="Clear the chat">
            <Button type="text" size="small" icon={<Eraser size={15} />} />
          </Tooltip>
        </Popconfirm>
      </div>

      <div className={styles.msgs}>
        {msgs.length === 0 && (
          <>
            <div className={styles.hello}>
              Tell me what to change on this screen – colours, icons, sizes, names, positions, or add and remove
              items. I can draw new icons, and you can attach, paste or drop a screenshot of any HMI screen: I
              restyle this screen like it or build a new screen from it. Select items on the screen first to say
              &quot;this&quot;.
            </div>
            <div className={styles.starters}>
              {STARTERS.map((s) => (
                <button key={s} className={styles.starter} onClick={() => send(s)}>
                  {s}
                </button>
              ))}
              <button className={styles.starter} onClick={() => fileRef.current?.click()}>
                <ImagePlus size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
                Attach a screenshot and build the same screen
              </button>
            </div>
          </>
        )}

        {msgs.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className={styles.userWrap}>
              {!!m.images?.length && (
                <div className={styles.userImgs}>
                  {m.images.map((s, j) => (
                    <a key={j} href={imgSrc(s)} target="_blank" rel="noreferrer">
                      {s.startsWith('data:application/pdf') ? (
                        <div className={styles.pdfChip}>PDF</div>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={imgSrc(s)} alt="screenshot" />
                      )}
                    </a>
                  ))}
                </div>
              )}
              {stripSel(m.content).trim() && <div className={styles.user}>{stripSel(m.content)}</div>}
            </div>
          ) : (
            <div key={i} className={styles.bot}>
              {m.content}
              {m.status && (
                <div className={styles.status}>
                  <Loader2 size={14} className={styles.spin} /> {m.status}
                </div>
              )}
              {busy && i === last && !m.content && !m.status && !m.actions?.length && !m.error && !m.screen && (
                <span className={styles.thinking}>
                  <span />
                  <span />
                  <span />
                </span>
              )}
              {m.actions?.map((a, j) => (
                <div key={j} className={styles.action}>
                  <CheckCircle2 size={15} />
                  <span>{a}</span>
                  {m.version ? <span className={styles.ver}>v{m.version}</span> : null}
                </div>
              ))}
              {m.screen && (
                <div className={styles.newScreen}>
                  <div className={styles.newScreenHead}>
                    <LayoutTemplate size={18} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className={styles.suggTitle} style={{ margin: 0 }}>
                        Designed: {m.screen.name}
                      </div>
                      <div className={styles.muted}>{m.screen.summary}</div>
                    </div>
                  </div>
                  {adopted[m.screen.screen_id] !== 'done' && (
                    <>
                      <a href={api.previewUrl(m.screen.screen_id, platform, 1)} target="_blank" rel="noreferrer" title="Open the preview">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className={styles.newScreenImg} src={api.previewUrl(m.screen.screen_id, platform, 1)} alt={m.screen.name} />
                      </a>
                      <div className={styles.newScreenBtns}>
                        <Button type="primary" size="small" onClick={() => adopt(m.screen!.screen_id)}>
                          Use on this screen
                        </Button>
                        <Button size="small" onClick={() => router.push(ROUTES.SCREENS.DESIGNER(m.screen!.screen_id))}>
                          Open as a new screen
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}
              {m.suggestions && (
                <div className={styles.sugg}>
                  <div className={styles.suggTitle}>{m.suggestions.title}</div>
                  {m.suggestions.options.length === 0 ? (
                    <span className={styles.muted}>No matching icons in the library.</span>
                  ) : (
                    <div className={styles.suggGrid}>
                      {m.suggestions.options.map((o) => (
                        <div
                          key={o.id}
                          className={`${styles.opt} ${picked[`${i}`] === o.id ? styles.optOn : ''}`}
                          onClick={() => pickIcon(i, m.suggestions!.target_ids, o)}
                          title={o.label}
                        >
                          <div className={styles.optImg}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={apiUrl(o.preview)} alt={o.label} loading="lazy" />
                          </div>
                          <div className={styles.optLabel}>{o.label}</div>
                          <div className={styles.optSrc}>{o.source}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {placing[`${i}`] && (
                    <div className={styles.place}>
                      <div className={styles.placeQ}>
                        Where should &quot;{placing[`${i}`].label}&quot; go? Click an item – or select one on the screen.
                      </div>
                      <div className={styles.qopts}>
                        {[...objects]
                          .filter((o) => o.label && (o.kind === 'equipment' || o.kind === 'valve'))
                          .sort((a, b) => (a.kind === b.kind ? b.width * b.height - a.width * a.height : a.kind === 'equipment' ? -1 : 1))
                          .slice(0, 18)
                          .map((o) => (
                            <button key={o.id} className={styles.qopt} onClick={() => pickIcon(i, [o.id], placing[`${i}`])}>
                              {o.label}
                            </button>
                          ))}
                        <button className={`${styles.qopt} ${styles.qoptNew}`} onClick={() => addWithIcon(i, placing[`${i}`])}>
                          + Add as a new item
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    className={styles.genBtn}
                    disabled={busy}
                    onClick={() =>
                      send(
                        m.suggestions!.options.some((o) => o.id.startsWith('gen:'))
                          ? 'Draw 3 more, different icon variants for the same item'
                          : 'None of these fit – draw new icons with AI for the same item',
                      )
                    }
                  >
                    <Paintbrush size={14} />
                    {m.suggestions.options.some((o) => o.id.startsWith('gen:'))
                      ? 'Draw other variants'
                      : 'None fit – draw a new icon with AI'}
                  </button>
                </div>
              )}
              {m.question && (
                <div>
                  <div style={{ marginTop: 6, fontWeight: 600 }}>{m.question.question}</div>
                  {m.question.options.some((o) => symbolKey(o)) ? (
                    // choices that name a symbol: show them as pictures
                    <div className={styles.suggGrid} style={{ marginTop: 8 }}>
                      {m.question.options.map((o) => {
                        const key = symbolKey(o);
                        return (
                          <div key={o} className={styles.opt} onClick={() => !busy && send(o)} title={o}>
                            <div className={styles.optImg}>
                              {key ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={apiUrl(`/api/icons/movicon/${key}.svg`)} alt={o} loading="lazy" />
                              ) : null}
                            </div>
                            <div className={styles.optLabel}>{o.replace(/\s*\([A-Z_]+\)\s*$/, '')}</div>
                            {key && <div className={styles.optSrc}>{key}</div>}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={styles.qopts}>
                      {m.question.options.map((o) => (
                        <button key={o} className={styles.qopt} disabled={busy} onClick={() => send(o)}>
                          {o}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {m.error && <div className={styles.error}>{m.error}</div>}
            </div>
          ),
        )}
        <div ref={end} />
      </div>

      {shots.length > 0 && (
        <div className={styles.shots}>
          {shots.map((s, i) => (
            <div key={i} className={styles.shot}>
              {s.startsWith('data:application/pdf') ? (
                <div className={styles.pdfChip}>PDF</div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s} alt="screenshot" />
              )}
              <button onClick={() => setShots((x) => x.filter((_, j) => j !== i))} title="Remove">
                <X size={12} />
              </button>
            </div>
          ))}
          <div className={styles.shotQuick}>
            <button disabled={busy} onClick={() => send('Design the complete HMI screen from this (screenshot or P&ID)')}>
              Design the screen
            </button>
            <button disabled={busy} onClick={() => send('Restyle the current screen to look like this screenshot')}>
              Restyle mine like it
            </button>
          </div>
        </div>
      )}

      <div className={styles.composer}>
        <Tooltip title="Attach a screenshot (or paste / drop one)">
          <Button icon={<ImagePlus size={16} />} onClick={() => fileRef.current?.click()} />
        </Tooltip>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <Input.TextArea
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoSize={{ minRows: 1, maxRows: 5 }}
          placeholder={
            shots.length
              ? 'What should I do with the screenshot?'
              : selected.length
                ? `Change ${selected.length === 1 ? selected[0].label || 'the selected item' : `${selected.length} selected items`}…`
                : 'e.g. make the valves green · paste a screenshot'
          }
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.some((f) => f.type.startsWith('image/'))) {
              e.preventDefault();
              addFiles(files);
            }
          }}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
        />
        {busy ? (
          <Tooltip title="Stop">
            <Button icon={<Square size={14} />} onClick={() => abort.current?.abort()} />
          </Tooltip>
        ) : (
          <Button
            type="primary"
            icon={<CornerDownLeft size={15} />}
            disabled={!text.trim() && !shots.length}
            onClick={() => send(text)}
          />
        )}
      </div>
    </div>
  );
};

export default AIPanel;
