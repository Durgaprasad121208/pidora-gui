'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Empty, Form, Input, Modal, Segmented, Spin } from 'antd';
import { FolderKanban, Plus } from 'lucide-react';
import PageHeader from '@/components/ui/page-header/PageHeader';
import { SubmitButton } from '@/components/ui/app-button/AppButton';
import { notify } from '@/lib/utils/notification';
import { api } from '@/lib/api';
import { ROUTES } from '@/constants/routes';
import type { Platform, Project } from './types';
import styles from './Projects.module.css';

export const ProjectsPage: React.FC = () => {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    api
      .projects()
      .then(setProjects)
      .catch((e) => {
        setProjects([]);
        notify.error('Could not load projects', { description: (e as Error).message });
      });
  }, []);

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
      {projects === null ? (
        <Spin />
      ) : projects.length === 0 ? (
        <Empty className={styles.empty} description="No projects yet">
          <SubmitButton icon={<Plus size={16} />} onClick={() => setOpen(true)}>
            Create your first project
          </SubmitButton>
        </Empty>
      ) : (
        <div className={styles.grid}>
          {projects.map((p) => (
            <Card key={p.id} className={styles.card} onClick={() => router.push(`/projects/${p.id}`)}>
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
      )}

      <Modal
        title="New project"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={create}
        okText="Create project"
        confirmLoading={saving}
        destroyOnHidden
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
      </Modal>
    </div>
  );
};

export default ProjectsPage;
