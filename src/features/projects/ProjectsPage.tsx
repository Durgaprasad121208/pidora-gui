'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Empty, Form, Input, Pagination, Segmented, Select, Space, Spin } from 'antd';
import { FolderKanban, Plus, Search } from 'lucide-react';
import { CancelButton, FloatingDrawer, PageHeader, SubmitButton } from '@/components/ui';
import { useFormDebounce } from '@/lib/hooks/useFormDebounce';
import { notify } from '@/lib/utils/notification';
import { api } from '@/lib/api';
import { ROUTES } from '@/constants/routes';
import type { Platform, Project, ProjectQuery } from './types';
import styles from './Projects.module.css';

export const ProjectsPage: React.FC = () => {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useFormDebounce(search, 350);
  const [query, setQuery] = useState<ProjectQuery>({ page: 1, page_size: 12, search: '', platform: '', sort: 'updated_at', order: 'desc' });
  const filtered = !!(query.search || query.platform);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    setLoading(true);
    api
      .projects(query)
      .then((r) => {
        setProjects(r.items);
        setTotal(r.total);
      })
      .catch((e) => {
        setProjects([]);
        notify.error('Could not load projects', { description: (e as Error).message });
      })
      .finally(() => setLoading(false));
  }, [query]);

  useEffect(() => {
    setQuery((q) => (q.search === debouncedSearch ? q : { ...q, search: debouncedSearch, page: 1 }));
  }, [debouncedSearch]);

  const sortValue = `${query.sort}:${query.order}`;

  const create = async () => {
    const v = await form.validateFields();
    setSaving(true);
    try {
      const p = await api.createProject(v);
      notify.success(`Project "${p.name}" created`);
      router.push(ROUTES.PROJECTS.DETAIL(p.id));
    } catch (e) {
      notify.error('Could not create the project', { description: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        overline="WORKSPACE"
        title="Projects"
        subtitle="One project per plant or client order. Upload its P&IDs (and MIL) and PIDORA designs the WinCC / Movicon screens."
        actions={
          <SubmitButton icon={<Plus size={16} />} onClick={() => setOpen(true)}>
            New project
          </SubmitButton>
        }
      />
      <div className={styles.toolbar}>
        <Input
          allowClear
          prefix={<Search size={15} style={{ opacity: 0.5 }} />}
          placeholder="Search projects by name, client or description"
          className={styles.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Segmented<Platform | ''>
          value={query.platform ?? ''}
          onChange={(v) => setQuery((q) => ({ ...q, platform: v, page: 1 }))}
          options={[
            { label: 'All', value: '' },
            { label: 'Movicon', value: 'movicon' },
            { label: 'WinCC', value: 'wincc' },
          ]}
        />
        <Select
          className={styles.sort}
          value={sortValue}
          onChange={(v: string) => {
            const [sort, order] = v.split(':') as [ProjectQuery['sort'], ProjectQuery['order']];
            setQuery((q) => ({ ...q, sort, order, page: 1 }));
          }}
          options={[
            { value: 'updated_at:desc', label: 'Recently updated' },
            { value: 'created_at:desc', label: 'Newest first' },
            { value: 'created_at:asc', label: 'Oldest first' },
            { value: 'name:asc', label: 'Name A–Z' },
            { value: 'name:desc', label: 'Name Z–A' },
            { value: 'client:asc', label: 'Client A–Z' },
          ]}
        />
        {loading && projects !== null && <Spin size="small" />}
      </div>
      {projects === null ? (
        <Spin />
      ) : projects.length === 0 && filtered ? (
        <Empty className={styles.empty} description={`No project matches${query.search ? ` “${query.search}”` : ''}`}>
          <Button
            onClick={() => {
              setSearch('');
              setQuery((q) => ({ ...q, search: '', platform: '', page: 1 }));
            }}
          >
            Clear search
          </Button>
        </Empty>
      ) : projects.length === 0 ? (
        <Empty className={styles.empty} description="No projects yet">
          <SubmitButton icon={<Plus size={16} />} onClick={() => setOpen(true)}>
            Create your first project
          </SubmitButton>
        </Empty>
      ) : (
        <>
          <div className={styles.grid}>
            {projects.map((p) => (
              <Card key={p.id} className={styles.card} onClick={() => router.push(ROUTES.PROJECTS.DETAIL(p.id))}>
                <div className={styles.cardTop}>
                  <div className={styles.badge}>
                    <FolderKanban size={20} />
                  </div>
                  <div>
                    <div className={styles.name}>{p.name}</div>
                    <div className={styles.client}>
                      {p.client || 'No client'} · {p.platform === 'wincc' ? 'WinCC' : 'Movicon'}
                    </div>
                  </div>
                </div>
                <div className={styles.desc}>{p.description}</div>
                <div className={styles.stats}>
                  <span>
                    <b>{p.drawings ?? 0}</b>P&amp;IDs
                  </span>
                  <span>
                    <b>{p.screens ?? 0}</b>screens
                  </span>
                  <span>Updated {new Date(p.updated_at).toLocaleDateString()}</span>
                </div>
              </Card>
            ))}
          </div>
          <div className={styles.pager}>
            <Pagination
              current={query.page}
              pageSize={query.page_size}
              total={total}
              showSizeChanger
              pageSizeOptions={[12, 24, 48, 96]}
              showTotal={(t, [a, b]) => `${a}–${b} of ${t} projects`}
              onChange={(page, page_size) =>
                setQuery((q) => ({ ...q, page: page_size !== q.page_size ? 1 : page, page_size }))
              }
            />
          </div>
        </>
      )}

      <FloatingDrawer
        title="New project"
        open={open}
        onClose={() => setOpen(false)}
        destroyOnHidden
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <CancelButton onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </CancelButton>
            <SubmitButton loading={saving} onClick={create}>
              Create project
            </SubmitButton>
          </Space>
        }
      >
        <Form form={form} layout="vertical" initialValues={{ platform: 'movicon' }} requiredMark={false}>
          <Form.Item name="name" label="Project name" rules={[{ required: true, message: 'Give the project a name' }]}>
            <Input placeholder="e.g. HDL-04 Solvent Recovery" autoFocus />
          </Form.Item>
          <Form.Item name="client" label="Client">
            <Input placeholder="e.g. Dasami Lab" />
          </Form.Item>
          <Form.Item name="platform" label="Target HMI">
            <Segmented<Platform>
              options={[
                { label: 'Movicon', value: 'movicon' },
                { label: 'WinCC', value: 'wincc' },
              ]}
            />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} placeholder="Optional" />
          </Form.Item>
        </Form>
      </FloatingDrawer>
    </div>
  );
};

export default ProjectsPage;
