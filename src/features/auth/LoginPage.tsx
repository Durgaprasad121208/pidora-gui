'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Button, Form, Input } from 'antd';
import { Lock, LogIn, User as UserIcon, Workflow } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { authService } from './services/authService';
import styles from './Auth.module.css';

export const LoginPage: React.FC = () => {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = params.get('next');
  const target = next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith(ROUTES.AUTH.LOGIN) ? next : ROUTES.PROJECTS.LIST;

  const onFinish = async (v: { username: string; password: string }) => {
    setBusy(true);
    setError(null);
    try {
      await authService.login(v.username, v.password);
      router.replace(target);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.brand}>
        <div className={styles.logo}>
          <span className={styles.logoMark}>
            <Workflow size={22} color="#fff" />
          </span>
          PIDORA Studio
        </div>
        <div className={styles.pitch}>
          <h1>From P&amp;ID to HMI screens and PLC logic.</h1>
          <p>
            Read the P&amp;ID, design WinCC and Movicon screens with the AI designer, and turn the control philosophy into
            ladder and SCL for Siemens TIA Portal.
          </p>
          <div className={styles.flow}>
            <span className={styles.chip}>P&amp;ID + MIL</span>→<span className={styles.chip}>HMI screens</span>→
            <span className={styles.chip}>Control philosophy</span>→<span className={styles.chip}>Ladder / SCL</span>
          </div>
        </div>
        <div className={styles.foot}>P&amp;ID Intelligence + Operational Representation &amp; Automation · Enggis</div>
      </section>

      <section className={styles.formSide}>
        <div className={styles.card}>
          <h2>Sign in</h2>
          <div className={styles.sub}>Use the account your administrator created for you.</div>
          {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
          <Form layout="vertical" size="large" onFinish={onFinish} requiredMark={false} autoComplete="on">
            <Form.Item name="username" label="User name" rules={[{ required: true, message: 'Enter your user name' }]}>
              <Input prefix={<UserIcon size={16} />} autoFocus autoComplete="username" placeholder="e.g. admin" />
            </Form.Item>
            <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter your password' }]}>
              <Input.Password prefix={<Lock size={16} />} autoComplete="current-password" placeholder="Password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={busy} icon={<LogIn size={16} />}>
              Sign in
            </Button>
          </Form>
          <div className={styles.hint}>No account yet? The administrator creates users under Manage users.</div>
        </div>
      </section>
    </div>
  );
};

export default LoginPage;
