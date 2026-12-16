'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Button,
  Card,
  Empty,
  FloatButton,
  Input,
  InputNumber,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Upload,
} from 'antd';
import {
  ArrowLeft,
  Sparkles,
  BookOpen,
  Cpu,
  Download,
  FileCode2,
  FileSpreadsheet,
  ListChecks,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Workflow,
} from 'lucide-react';
import PageHeader from '@/components/ui/page-header/PageHeader';
import { notify } from '@/lib/utils/notification';
import { api } from '@/lib/api';
import type { Device, Engineering, Interlock, Loop, Sequence, SeqTransition } from './types';
import EngineeringAI from './components/EngineeringAI';
import LadderView from './components/LadderView';
import { FEATURES } from '@/config/features';
import styles from './Engineering.module.css';

const KIND_LABEL: Record<string, string> = {
  onoff_valve: 'On/off valve',
  control_valve: 'Control valve',
  manual_valve: 'Hand valve',
  motor: 'Motor / pump',
  transmitter: 'Transmitter',
  switch: 'Switch',
};
const KIND_COLOR: Record<string, string> = {
  onoff_valve: 'red',
  control_valve: 'volcano',
  manual_valve: 'default',
  motor: 'magenta',
  transmitter: 'blue',
  switch: 'cyan',
};
const IO_COLOR: Record<string, string> = { DI: 'green', DO: 'red', AI: 'blue', AO: 'orange' };

const causeText = (c: { tag?: string; kind: string; value?: number; sp?: string }) =>
  c.kind === 'estop'
    ? 'E-STOP'
    : !c.tag
      ? c.kind.replace(/_/g, ' ')
      : `${c.tag} ${['>=', '<=', '>', '<'].includes(c.kind) ? `${c.kind} ${c.sp ?? c.value}` : c.kind}`;

const transText = (t: SeqTransition) =>
  t.type === 'timer'
    ? t.sp
      ? `after the time set point ${t.sp}`
      : `after ${t.seconds! >= 60 ? `${Math.round(t.seconds! / 60)} min` : `${t.seconds} s`}`
    : t.type === 'condition'
      ? `when ${causeText({ tag: t.tag, kind: t.kind || '', value: t.value })}`
      : `operator confirms${t.message ? ` (pop-up “${t.message}”)` : ''}`;

export const EngineeringPage: React.FC<{ id: string }> = ({ id }) => {
  const router = useRouter();
  const [eng, setEng] = useState<Engineering | null>(null);
  const [tab, setTab] = useState('devices');
  const [busy, setBusy] = useState<string | null>(null);
  const [version, setVersion] = useState('0');
  const [aiOpen, setAiOpen] = useState(false);
  const [codeKind, setCodeKind] = useState<'scl' | 'plcopen'>('scl');
  const [code, setCode] = useState<string>('');
  const [newIl, setNewIl] = useState<{ ctag?: string; ckind?: string; etag?: string; eact?: string; text: string }>({ text: '' });

  const load = useCallback(
    () =>
      api
        .engineering(id)
        .then((e) => {
          setEng(e);
        })
        .catch((e) => notify.error('Could not load the engineering data', { description: (e as Error).message })),
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  const devices = useMemo(() => eng?.model.devices ?? [], [eng]);
  const devOf = useMemo(() => Object.fromEntries(devices.map((d) => [d.tag, d])), [devices]);
  const transmitters = devices.filter((d) => d.kind === 'transmitter');
  const actuated = devices.filter((d) => ['onoff_valve', 'control_valve', 'motor'].includes(d.kind));
  const causeTags = devices.filter((d) => ['transmitter', 'switch', 'motor', 'onoff_valve'].includes(d.kind));

  const loadCode = useCallback(
    (k: 'scl' | 'plcopen') =>
      fetch(api.codeUrl(id, k))
        .then((r) => r.text())
        .then(setCode)
        .catch(() => setCode('// could not load')),
    [id],
  );
  useEffect(() => {
    if (tab === 'code' && eng?.cp) loadCode(codeKind);
  }, [tab, codeKind, loadCode, eng?.cp, version]);

  if (!eng) return <Spin style={{ margin: 40 }} />;
  const { logic } = eng;

  const saveLogic = async (part: Partial<typeof logic>, msg?: string) => {
    try {
      const l = await api.saveLogic(id, part);
      setEng((e) => (e ? { ...e, logic: l } : e));
      if (msg) notify.success(msg);
    } catch (e) {
      notify.error('Could not save', { description: (e as Error).message });
    }
  };

  const saveDevice = async (d: Device, changes: Partial<Device>) => {
    await api.saveDevice(id, d.tag, changes);
    load();
  };

  // ------------------------------------------------------------------ tabs
  const ioCount = eng.io.reduce<Record<string, number>>((a, r) => ({ ...a, [r.io]: (a[r.io] || 0) + 1 }), {});

  const devicesTab = (
    <>
      <div className={styles.stats}>
        {Object.entries(KIND_LABEL).map(([k, l]) => (
          <div key={k} className={styles.stat}>
            <b>{devices.filter((d) => d.kind === k).length}</b>
            <span>{l}s</span>
          </div>
        ))}
        <div className={styles.stat}>
          <b>{eng.io.length}</b>
          <span>
            I/O · {['DI', 'DO', 'AI', 'AO'].map((k) => `${ioCount[k] || 0} ${k}`).join(' · ')}
          </span>
        </div>
      </div>
      <Table<Device>
        size="small"
        rowKey="tag"
        pagination={{ pageSize: 50, hideOnSinglePage: true }}
        dataSource={devices}
        columns={[
          { title: 'Tag', dataIndex: 'tag', width: 110, render: (t) => <b>{t}</b> },
          { title: 'Kind', dataIndex: 'kind', width: 130, render: (k) => <Tag color={KIND_COLOR[k]}>{KIND_LABEL[k]}</Tag> },
          { title: 'Service', dataIndex: 'service', ellipsis: true },
          { title: 'Equipment', dataIndex: 'equipment', width: 170, ellipsis: true },
          {
            title: 'Range',
            width: 230,
            render: (_, d) =>
              d.kind === 'transmitter' ? (
                <Space size={4}>
                  <InputNumber size="small" style={{ width: 70 }} defaultValue={d.lo} onBlur={(e) => saveDevice(d, { lo: Number(e.target.value) })} />
                  <span>–</span>
                  <InputNumber size="small" style={{ width: 70 }} defaultValue={d.hi} onBlur={(e) => saveDevice(d, { hi: Number(e.target.value) })} />
                  <Input size="small" style={{ width: 60 }} defaultValue={d.unit} onBlur={(e) => saveDevice(d, { unit: e.target.value })} />
                </Space>
              ) : null,
          },
          {
            title: 'From',
            dataIndex: 'range_from',
            width: 80,
            render: (r) => (r ? <Tag color={r === 'MIL' ? 'green' : 'default'}>{r}</Tag> : null),
          },
          { title: 'HMI tag', dataIndex: 'hmi', width: 140, render: (t) => <code>{t}</code> },
        ]}
      />
    </>
  );

  const ioTab = (
    <Table
      size="small"
      rowKey="signal"
      pagination={{ pageSize: 60, hideOnSinglePage: true }}
      dataSource={eng.io}
      columns={[
        { title: 'Signal', dataIndex: 'signal', width: 150, render: (t) => <code>{t}</code> },
        { title: 'IO', dataIndex: 'io', width: 60, render: (t) => <Tag color={IO_COLOR[t]}>{t}</Tag> },
        { title: 'Address', dataIndex: 'address', width: 90 },
        { title: 'Card', dataIndex: 'card', width: 190 },
        { title: 'Ch', dataIndex: 'channel', width: 50 },
        { title: 'Description', dataIndex: 'desc', ellipsis: true },
        { title: 'Range', dataIndex: 'range', width: 140 },
      ]}
    />
  );

  const alarmsTab = (
    <Table
      size="small"
      rowKey="alarm"
      pagination={{ pageSize: 60, hideOnSinglePage: true }}
      dataSource={eng.alarms}
      columns={[
        { title: 'Alarm', dataIndex: 'alarm', width: 130, render: (t) => <code>{t}</code> },
        {
          title: 'Class',
          dataIndex: 'class',
          width: 90,
          render: (c) => <Tag color={c === 'Alarm' ? 'red' : c === 'Warning' ? 'gold' : 'purple'}>{c}</Tag>,
        },
        {
          title: 'Limit',
          width: 140,
          render: (_, a) =>
            a.limit === null ? (
              '–'
            ) : (
              <Space size={4}>
                <InputNumber
                  size="small"
                  style={{ width: 80 }}
                  defaultValue={a.limit}
                  onBlur={(e) => devOf[a.tag] && saveDevice(devOf[a.tag], { [`lim_${a.type}`]: Number(e.target.value) } as Partial<Device>)}
                />
                <span className={styles.muted}>{a.unit}</span>
              </Space>
            ),
        },
        { title: 'Alarm text', dataIndex: 'text', ellipsis: true },
      ]}
    />
  );

  const loopsTab = (
    <>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        title="Each control valve is paired with the transmitter it controls, proposed from the P&ID (same equipment, line service, distance). Change the measured value, setpoint and tuning here – the PLC code follows."
      />
      <div className={styles.bar}>
        <Popconfirm title="Replace these loops with fresh proposals from the P&ID?" onConfirm={() => api.proposeLoops(id).then(load)}>
          <Button icon={<RefreshCw size={14} />}>Propose again</Button>
        </Popconfirm>
      </div>
      <Table<Loop>
        size="small"
        rowKey="id"
        pagination={false}
        dataSource={logic.loops}
        locale={{ emptyText: 'No control valves on this drawing' }}
        columns={[
          { title: 'Loop', dataIndex: 'id', width: 80, render: (t) => <b>{t}</b> },
          { title: 'Valve', dataIndex: 'cv', width: 80 },
          {
            title: 'Measured by',
            width: 150,
            render: (_, lp, i) => (
              <Select
                size="small"
                style={{ width: 130 }}
                value={lp.pv}
                options={transmitters.map((t) => ({ value: t.tag, label: `${t.tag} (${t.unit || t.fn})` }))}
                onChange={(v) => {
                  const loops = [...logic.loops];
                  loops[i] = { ...lp, pv: v, unit: devOf[v]?.unit || '' };
                  saveLogic({ loops });
                }}
              />
            ),
          },
          {
            title: 'Setpoint',
            width: 130,
            render: (_, lp, i) => (
              <Space size={4}>
                <InputNumber
                  size="small"
                  style={{ width: 80 }}
                  defaultValue={lp.sp}
                  onBlur={(e) => {
                    const loops = [...logic.loops];
                    loops[i] = { ...lp, sp: Number(e.target.value) };
                    saveLogic({ loops });
                  }}
                />
                <span className={styles.muted}>{lp.unit}</span>
              </Space>
            ),
          },
          ...(['kp', 'ti'] as const).map((k) => ({
            title: k === 'kp' ? 'Kp' : 'Ti (s)',
            width: 90,
            render: (_: unknown, lp: Loop, i: number) => (
              <InputNumber
                size="small"
                style={{ width: 70 }}
                defaultValue={lp[k]}
                onBlur={(e) => {
                  const loops = [...logic.loops];
                  loops[i] = { ...lp, [k]: Number(e.target.value) };
                  saveLogic({ loops });
                }}
              />
            ),
          })),
          {
            title: 'Action',
            width: 120,
            render: (_, lp, i) => (
              <Segmented
                size="small"
                value={lp.direct ? 'direct' : 'reverse'}
                options={[
                  { label: 'Reverse', value: 'reverse' },
                  { label: 'Direct', value: 'direct' },
                ]}
                onChange={(v) => {
                  const loops = [...logic.loops];
                  loops[i] = { ...lp, direct: v === 'direct' };
                  saveLogic({ loops });
                }}
              />
            ),
          },
          { title: 'Why', dataIndex: 'why', ellipsis: true, render: (t) => <span className={styles.muted}>{t}</span> },
        ]}
      />
    </>
  );

  const ilApproved = logic.interlocks.filter((i) => i.approved).length;
  const hasCp = !!eng.cp;
  const uploadCp = async (file: File) => {
    setBusy('cp');
    try {
      const r = await api.uploadControlPhilosophy(id, file);
      await load();
      setVersion(String(Date.now()));
      notify.success(
        `Control philosophy read: ${r.sequences} operations, ${r.interlocks} interlocks, ${r.setpoints} set points, ${r.permissives} permissives`,
        { description: r.unmapped.length ? `Not on this P&ID: ${r.unmapped.slice(0, 6).join(', ')}${r.unmapped.length > 6 ? ' …' : ''}` : undefined },
      );
      setTab('ladder');
    } catch (e) {
      notify.error('Could not read the control philosophy', { description: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };
  const uploadButton = (primary: boolean) => (
    <Upload accept=".docx,.pdf,.txt" showUploadList={false} beforeUpload={(f) => (uploadCp(f), false)}>
      <Button type={primary ? 'primary' : 'default'} icon={<BookOpen size={15} />} loading={busy === 'cp'}>
        {hasCp ? 'Upload a new control philosophy' : 'Upload control philosophy'}
      </Button>
    </Upload>
  );
  const needCp = (
    <Empty
      image={<BookOpen size={40} color="#94a3b8" />}
      description="The PLC logic (SCL, ST and ladder) is generated from the plant's control philosophy. Upload it (Word or PDF)."
    >
      {uploadButton(true)}
    </Empty>
  );
  const cpSummary = hasCp ? (
    <Card
      size="small"
      className={styles.addCard}
      title={
        <Space>
          <BookOpen size={15} /> Control philosophy: <b>{eng.cp!.filename}</b>
        </Space>
      }
      extra={uploadButton(false)}
    >
      <div className={styles.cpGrid}>
        <div>
          <b>Set points (HMI)</b>
          <ul>
            {(eng.setpoints ?? []).map((sp) => (
              <li key={sp.name}>
                <code>{sp.name}</code> – {sp.text} [{sp.unit}]
              </li>
            ))}
            {!eng.setpoints?.length && <li className={styles.muted}>none</li>}
          </ul>
        </div>
        <div>
          <b>Permissives</b>
          <ul>
            {(eng.permissives ?? []).map((p, i) => (
              <li key={i}>{p.description}</li>
            ))}
            {!eng.permissives?.length && <li className={styles.muted}>none</li>}
          </ul>
        </div>
      </div>
      {!!eng.cp_unmapped?.length && (
        <Alert type="warning" showIcon style={{ marginTop: 8 }} title={`Not found on this P&ID: ${eng.cp_unmapped.join(' · ')}`} />
      )}
    </Card>
  ) : (
    needCp
  );

  const interlocksTab = (
    <>
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 12 }}
        title="Basic process control interlocks only – not a safety instrumented system (SIS). Only APPROVED interlocks go into the PLC code."
      />
      <div className={styles.bar}>
        <span className={styles.muted}>
          {logic.interlocks.length} interlocks · {ilApproved} approved
        </span>
        <div style={{ flex: 1 }} />
        <Button
          disabled={!logic.interlocks.length}
          onClick={() => saveLogic({ interlocks: logic.interlocks.map((i) => ({ ...i, approved: true })) }, 'All interlocks approved')}
        >
          Approve all
        </Button>
      </div>
      <Card size="small" className={styles.addCard}>
        <Space wrap>
          <b>Add:</b> If
          <Select size="small" showSearch style={{ width: 110 }} placeholder="tag" value={newIl.ctag} onChange={(v) => setNewIl({ ...newIl, ctag: v })}
            options={[{ value: '__estop', label: 'E-STOP' }, ...causeTags.map((d) => ({ value: d.tag, label: d.tag }))]} />
          {newIl.ctag !== '__estop' && (
            <Select size="small" style={{ width: 110 }} placeholder="condition" value={newIl.ckind} onChange={(v) => setNewIl({ ...newIl, ckind: v })}
              options={(devOf[newIl.ctag || '']?.kind === 'transmitter' ? ['HH', 'H', 'L', 'LL'] : devOf[newIl.ctag || '']?.kind === 'switch' ? ['active', 'inactive'] : ['fault', 'trip', 'open', 'closed']).map((k) => ({ value: k, label: k }))} />
          )}
          then
          <Select size="small" style={{ width: 90 }} placeholder="action" value={newIl.eact} onChange={(v) => setNewIl({ ...newIl, eact: v })}
            options={['close', 'open', 'stop'].map((k) => ({ value: k, label: k }))} />
          <Select size="small" showSearch style={{ width: 120 }} placeholder="device" value={newIl.etag} onChange={(v) => setNewIl({ ...newIl, etag: v })}
            options={actuated.map((d) => ({ value: d.tag, label: d.tag }))} />
          <Input size="small" style={{ width: 220 }} placeholder="reason" value={newIl.text} onChange={(e) => setNewIl({ ...newIl, text: e.target.value })} />
          <Button
            size="small"
            icon={<Plus size={13} />}
            disabled={!newIl.ctag || !newIl.etag || !newIl.eact || (newIl.ctag !== '__estop' && !newIl.ckind)}
            onClick={() => {
              const il: Interlock = {
                id: `IL${String(logic.interlocks.length + 1).padStart(2, '0')}`,
                description: newIl.text,
                causes: [newIl.ctag === '__estop' ? { kind: 'estop' } : { tag: newIl.ctag, kind: newIl.ckind! }],
                effects: [{ tag: newIl.etag!, action: newIl.eact as 'close' | 'open' | 'stop' }],
                approved: true,
                source: 'engineer',
              };
              saveLogic({ interlocks: [...logic.interlocks, il] });
              setNewIl({ text: '' });
            }}
          >
            Add
          </Button>
        </Space>
      </Card>
      {logic.interlocks.length === 0 ? (
        <Empty description="No interlocks yet – let the AI draft them from the P&ID, or add them above" />
      ) : (
        <div className={styles.cards}>
          {logic.interlocks.map((il, i) => (
            <div key={`${il.id}-${i}`} className={`${styles.ilCard} ${il.approved ? styles.approved : ''}`}>
              <div className={styles.ilHead}>
                <b>{il.id}</b>
                <span className={styles.ilDesc}>{il.description}</span>
                {il.source === 'ai' && <Tag color="purple">AI</Tag>}
                <Tooltip title={il.approved ? 'Approved – in the PLC code' : 'Approve to put it in the PLC code'}>
                  <Switch
                    size="small"
                    checked={il.approved}
                    onChange={(v) => {
                      const interlocks = [...logic.interlocks];
                      interlocks[i] = { ...il, approved: v };
                      saveLogic({ interlocks });
                    }}
                  />
                </Tooltip>
                <Popconfirm title="Delete this interlock?" onConfirm={() => saveLogic({ interlocks: logic.interlocks.filter((_, j) => j !== i) })}>
                  <Button type="text" size="small" danger icon={<Trash2 size={13} />} />
                </Popconfirm>
              </div>
              <div className={styles.ilBody}>
                <span className={styles.ifThen}>IF</span>
                {il.causes.map((c, j) => (
                  <Tag key={j} color="red">
                    {causeText(c)}
                  </Tag>
                ))}
                <span className={styles.ifThen}>THEN</span>
                {il.effects.map((e, j) => (
                  <Tag key={j} color="blue">
                    {e.action} {e.tag ?? e.sequence}
                  </Tag>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );

  const sequencesTab = (
    <>
      {FEATURES.PLC_LOGIC && cpSummary}
      {logic.sequences.length === 0 ? (
        <Empty description="No sequences yet" />
      ) : (
        logic.sequences.map((sq, i) => (
          <Card
            key={`${sq.name}-${i}`}
            size="small"
            className={`${styles.seqCard} ${sq.approved ? styles.approved : ''}`}
            title={
              <Space>
                <Workflow size={15} />
                <b>{sq.name}</b>
                <span className={styles.muted}>{sq.description}</span>
                {sq.source === 'ai' && <Tag color="purple">AI</Tag>}
              </Space>
            }
            extra={
              <Space>
                <span className={styles.muted}>{sq.approved ? 'approved' : 'not approved'}</span>
                <Switch
                  size="small"
                  checked={sq.approved}
                  onChange={(v) => {
                    const sequences = [...logic.sequences];
                    sequences[i] = { ...sq, approved: v };
                    saveLogic({ sequences });
                  }}
                />
                <Popconfirm title="Delete this sequence?" onConfirm={() => saveLogic({ sequences: logic.sequences.filter((_, j) => j !== i) })}>
                  <Button type="text" size="small" danger icon={<Trash2 size={13} />} />
                </Popconfirm>
              </Space>
            }
          >
            <Table
              size="small"
              rowKey={(_, k) => String(k)}
              pagination={false}
              dataSource={sq.steps}
              columns={[
                { title: 'Step', width: 60, render: (_, __, k) => <b>{(k + 1) * 10}</b> },
                { title: 'Name', dataIndex: 'name', width: 220 },
                {
                  title: 'Actions',
                  render: (_, st) =>
                    st.actions.length ? (
                      st.actions.map((a, j) => (
                        <Tag key={j} color={a.action === 'open' || a.action === 'start' ? 'green' : a.action === 'setpoint' ? 'blue' : 'default'}>
                          {a.action} {a.tag}
                          {a.action === 'setpoint' ? ` = ${a.value}` : ''}
                        </Tag>
                      ))
                    ) : (
                      <span className={styles.muted}>hold</span>
                    ),
                },
                {
                  title: 'Next step',
                  width: 230,
                  render: (_, st, k) =>
                    st.transition.type === 'timer' && !st.transition.sp ? (
                      <Space size={4}>
                        after
                        <InputNumber
                          size="small"
                          style={{ width: 80 }}
                          defaultValue={st.transition.seconds}
                          onBlur={(e) => {
                            const sequences = [...logic.sequences];
                            const steps = [...sq.steps];
                            steps[k] = { ...st, transition: { ...st.transition, seconds: Number(e.target.value) } };
                            sequences[i] = { ...sq, steps };
                            saveLogic({ sequences });
                          }}
                        />
                        s
                      </Space>
                    ) : (
                      transText(st.transition)
                    ),
                },
              ]}
            />
          </Card>
        ))
      )}
    </>
  );

  const codeTab = !hasCp ? (
    needCp
  ) : (
    <>
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 12 }}
        title="Generated PLC code is a DRAFT: review, simulate and test it before use. Never for safety instrumented functions (SIS)."
        description={`It contains every device block, ${logic.loops.length} control loops, ${ilApproved} approved interlocks and ${logic.sequences.filter((s) => s.approved).length} approved sequences.`}
      />
      <div className={styles.bar}>
        <Segmented<'scl' | 'plcopen'>
          value={codeKind}
          onChange={setCodeKind}
          options={[
            { label: 'SCL – TIA Portal V19–V21 (S7-1500)', value: 'scl' },
            { label: 'ST – PLCopen XML (IEC 61131-3)', value: 'plcopen' },
          ]}
        />
        <div style={{ flex: 1 }} />
        <Button icon={<RefreshCw size={14} />} onClick={() => loadCode(codeKind)}>
          Refresh
        </Button>
      </div>
      <pre className={styles.code}>{code || 'Loading…'}</pre>
    </>
  );

  return (
    <div>
      <PageHeader
        overline={
          <a onClick={() => router.back()} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <ArrowLeft size={13} /> BACK
          </a>
        }
        title={`Engineering – ${eng.model.title}`}
        subtitle={FEATURES.PLC_LOGIC ? "Upload the control philosophy – PIDORA turns it into interlocks, sequences and the PLC logic (SCL, ST and ladder for Siemens TIA)." : "Devices, I/O list, alarms, control loops, interlocks and sequences of this P&ID."}
        actions={
          <Space wrap>
            <Button icon={<FileSpreadsheet size={15} />} href={api.listsUrl(id)}>
              Lists (Excel)
            </Button>
            {FEATURES.PLC_LOGIC && uploadButton(!hasCp)}
            <Button icon={<ListChecks size={15} />} href={api.reportUrl(id)} target="_blank">
              Validation report
            </Button>
            {FEATURES.PLC_LOGIC && (
            <Tooltip title={hasCp ? 'Ladder (LAD) program for TIA Portal V19 – import with the Version Control Interface, no Openness needed. Also SCL, PLCopen ST and lists.' : 'Upload the control philosophy first'}>
              <Button type="primary" icon={<Download size={15} />} href={hasCp ? api.plcUrl(id) : undefined} disabled={!hasCp}>
                PLC package (TIA)
              </Button>
            </Tooltip>
            )}
          </Space>
        }
      />
      {FEATURES.PLC_LOGIC && (
      <>
      <FloatButton
        className={styles.aiFab}
        type="primary"
        icon={<Sparkles size={20} />}
        tooltip={hasCp ? 'PIDORA AI – change the logic with a prompt' : 'Upload the control philosophy first'}
        style={{ insetInlineEnd: 28, insetBlockEnd: 28, width: 56, height: 56 }}
        onClick={() => (hasCp ? setAiOpen(true) : notify.info('Upload the control philosophy first – the AI changes the logic read from it'))}
      />
      <EngineeringAI
        open={aiOpen}
        drawingId={id}
        onClose={() => setAiOpen(false)}
        onChanged={() => {
          load();
          setVersion(String(Date.now()));
        }}
      />
      </>
      )}
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'devices', label: <span className={styles.tab}><Cpu size={14} /> Devices ({devices.length})</span>, children: devicesTab },
          { key: 'io', label: <span className={styles.tab}><FileSpreadsheet size={14} /> I/O list ({eng.io.length})</span>, children: ioTab },
          { key: 'alarms', label: <span className={styles.tab}><ShieldAlert size={14} /> Alarms ({eng.alarms.length})</span>, children: alarmsTab },
          { key: 'loops', label: <span className={styles.tab}><RefreshCw size={14} /> Control loops ({logic.loops.length})</span>, children: loopsTab },
          {
            key: 'interlocks',
            label: <span className={styles.tab}><ShieldAlert size={14} /> Interlocks ({ilApproved}/{logic.interlocks.length})</span>,
            children: interlocksTab,
          },
          {
            key: 'sequences',
            label: <span className={styles.tab}><Workflow size={14} /> Sequences ({logic.sequences.filter((s) => s.approved).length}/{logic.sequences.length})</span>,
            children: sequencesTab,
          },
          // PLC logic (ladder, SCL / ST) - switched off, see config/features.ts
          ...(FEATURES.PLC_LOGIC ? [
          {
            key: 'ladder',
            label: <span className={styles.tab}><Workflow size={14} /> Ladder (LAD)</span>,
            children: hasCp ? <LadderView drawingId={id} version={version + JSON.stringify(logic).length} /> : needCp,
          },
          { key: 'code', label: <span className={styles.tab}><FileCode2 size={14} /> SCL / ST code</span>, children: codeTab },
          ] : []),
        ]}
      />
    </div>
  );
};

export default EngineeringPage;
