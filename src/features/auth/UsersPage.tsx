'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Form, Input, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { Copy, KeyRound, Search, Trash2, UserPlus } from 'lucide-react';
import { CancelButton, FloatingDrawer, PageHeader, SubmitButton } from '@/components/ui';
import { useFormDebounce } from '@/lib/hooks/useFormDebounce';
import { notify } from '@/lib/utils/notification';
import { useAuth } from './AuthProvider';
import { authService } from './services/authService';
import type { Role, User, UserInput, UserQuery } from './types';
import styles from './Auth.module.css';

const ROLE_COLOR: Record<Role, string> = { admin: 'purple', engineer: 'blue' };

export const UsersPage: React.FC = () => {
  const { user: me, isAdmin } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState<UserQuery>({ page: 1, page_size: 10, search: '', role: '', sort: 'username', order: 'asc' });
  const [search, setSearch] = useState('');
  const debouncedSearch = useFormDebounce(search, 350);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [creds, setCreds] = useState<{ username: string; name?: string; password: string } | null>(null);
  const [form] = Form.useForm();

  const load = useCallback(() => {
    setLoading(true);
    authService
      .users(query)
      .then((r) => {
        if (!r.items.length && r.total > 0 && (query.page ?? 1) > 1) {
          setQuery((q) => ({ ...q, page: Math.max(1, Math.ceil(r.total / (q.page_size ?? 10))) })); // page gone after a delete
          return;
        }
        setUsers(r.items);
        setTotal(r.total);
      })
      .catch((e) => notify.error('Could not load the users', { description: (e as Error).message }))
      .finally(() => setLoading(false));
  }, [query]);

  useEffect(() => {
    setQuery((q) => (q.search === debouncedSearch ? q : { ...q, search: debouncedSearch, page: 1 }));
  }, [debouncedSearch]);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const update = async (u: User, ch: UserInput) => {
    try {
      const r = await authService.updateUser(u.id, ch);
      if (r.temp_password) setCreds({ username: u.username, name: u.name, password: r.temp_password });
      load();
    } catch (e) {
      notify.error('Could not update the user', { description: (e as Error).message });
    }
  };

  if (!isAdmin) {
    return <PageHeader title="Users" subtitle="Only an administrator can manage users." />;
  }

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Accounts that can sign in to PIDORA Studio. Admins also manage users."
        actions={
          <Button type="primary" icon={<UserPlus size={15} />} onClick={() => setAddOpen(true)}>
            Add user
          </Button>
        }
      />
      <Space style={{ marginBottom: 12 }} wrap>
        <Input
          allowClear
          prefix={<Search size={15} style={{ opacity: 0.5 }} />}
          placeholder="Search user name or name"
          style={{ width: 280 }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          style={{ width: 160 }}
          value={query.role}
          onChange={(v) => setQuery((q) => ({ ...q, role: v, page: 1 }))}
          options={[
            { value: '', label: 'All roles' },
            { value: 'admin', label: 'Admin' },
            { value: 'engineer', label: 'Engineer' },
          ]}
        />
      </Space>
      <Table<User>
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={users}
        onChange={(p, _f, sorter) => {
          const s = Array.isArray(sorter) ? sorter[0] : sorter;
          setQuery((q) => ({
            ...q,
            page: p.pageSize !== q.page_size ? 1 : p.current ?? 1,
            page_size: p.pageSize ?? 10,
            sort: (s?.order && (s.field as UserQuery['sort'])) || 'username',
            order: s?.order === 'descend' ? 'desc' : 'asc',
          }));
        }}
        pagination={{
          size: 'medium',
          current: query.page,
          pageSize: query.page_size,
          total,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50, 100],
          showTotal: (t, [a, b]) => `${a}–${b} of ${t} users`,
        }}
        columns={[
          { title: 'User name', dataIndex: 'username', sorter: true, render: (t, u) => (
              <>
                <b>{t}{u.id === me?.id ? ' (you)' : ''}</b>{' '}
                {u.must_change_password && <Tag color="gold">first sign-in pending</Tag>}
                {u.locked && <Tag color="red">locked</Tag>}
              </>
            ),
          },
          { title: 'Name', dataIndex: 'name', sorter: true },
          {
            title: 'Role',
            dataIndex: 'role',
            width: 150,
            render: (r: Role, u) => (
              <Select
                size="small"
                value={r}
                style={{ width: 120 }}
                disabled={u.id === me?.id}
                onChange={(v) => update(u, { role: v })}
                options={[
                  { value: 'admin', label: <Tag color={ROLE_COLOR.admin}>admin</Tag> },
                  { value: 'engineer', label: <Tag color={ROLE_COLOR.engineer}>engineer</Tag> },
                ]}
              />
            ),
          },
          {
            title: 'Active',
            dataIndex: 'active',
            width: 90,
            render: (a: boolean, u) => <Switch size="small" checked={a} disabled={u.id === me?.id} onChange={(v) => update(u, { active: v })} />,
          },
          { title: 'Last login', dataIndex: 'last_login', width: 190, sorter: true, render: (t) => (t ? new Date(t).toLocaleString() : '–') },
          {
            title: '',
            width: 110,
            render: (_, u) => (
              <>
                <Popconfirm
                  title={`New password for ${u.username}?`}
                  description="A new Pidora@… password is generated; the old one stops working and the account is unlocked."
                  okText="Generate"
                  onConfirm={() => update(u, { reset_password: true })}
                >
                  <Tooltip title="Generate a new password">
                    <Button type="text" icon={<KeyRound size={15} />} />
                  </Tooltip>
                </Popconfirm>
                {u.id !== me?.id && (
                  <Popconfirm
                    title={`Delete ${u.username}?`}
                    onConfirm={async () => {
                      try {
                        await authService.deleteUser(u.id);
                        load();
                      } catch (e) {
                        notify.error('Could not delete', { description: (e as Error).message });
                      }
                    }}
                  >
                    <Button type="text" danger icon={<Trash2 size={15} />} />
                  </Popconfirm>
                )}
              </>
            ),
          },
        ]}
      />

      <FloatingDrawer
        open={addOpen}
        title="Add user"
        onClose={() => setAddOpen(false)}
        destroyOnHidden
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <CancelButton onClick={() => setAddOpen(false)} disabled={creating}>
              Cancel
            </CancelButton>
            <SubmitButton loading={creating} onClick={() => form.submit()}>
              Create
            </SubmitButton>
          </Space>
        }
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ role: 'engineer' }}
          onFinish={async (v) => {
            setCreating(true);
            try {
              const r = await authService.createUser(v);
              if (r.temp_password) setCreds({ username: r.username, name: r.name, password: r.temp_password });
              notify.success(`User ${v.username} created`);
              setAddOpen(false);
              form.resetFields();
              load();
            } catch (e) {
              notify.error('Could not create the user', { description: (e as Error).message });
            } finally {
              setCreating(false);
            }
          }}
        >
          <Form.Item name="username" label="User name" rules={[{ required: true, min: 3 }]}>
            <Input autoComplete="off" />
          </Form.Item>
          <Form.Item name="name" label="Full name">
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Role">
            <Select options={[{ value: 'engineer', label: 'Engineer' }, { value: 'admin', label: 'Admin' }]} />
          </Form.Item>
          <Alert
            type="info"
            showIcon
            title="The password is generated (Pidora@ + 3 digits) and shown once after you create the user. The user chooses their own password at the first sign-in."
          />
        </Form>
      </FloatingDrawer>

      <Modal
        open={!!creds}
        title="Sign-in details"
        footer={
          <Button type="primary" onClick={() => setCreds(null)}>
            Done
          </Button>
        }
        onCancel={() => setCreds(null)}
        destroyOnHidden
      >
        <p style={{ marginTop: 0 }}>
          Give these to <b>{creds?.name || creds?.username}</b>. The password is shown only now – the user must choose
          their own password at the first sign-in.
        </p>
        <div className={styles.creds}>
          <span>User name</span>
          <Typography.Text strong copyable>
            {creds?.username}
          </Typography.Text>
          <span>Password</span>
          <Typography.Text strong copyable code>
            {creds?.password}
          </Typography.Text>
          <span>Sign in at</span>
          <Typography.Text copyable>{typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login'}</Typography.Text>
        </div>
        <Button
          style={{ marginTop: 12 }}
          icon={<Copy size={14} />}
          onClick={() => {
            navigator.clipboard.writeText(
              `PIDORA Studio\nSign in: ${window.location.origin}/login\nUser name: ${creds?.username}\nPassword: ${creds?.password}\n(choose your own password at the first sign-in)`,
            );
            notify.success('Copied');
          }}
        >
          Copy all
        </Button>
      </Modal>
    </div>
  );
};

export default UsersPage;
