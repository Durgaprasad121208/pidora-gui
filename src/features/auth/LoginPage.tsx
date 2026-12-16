'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Button, Form, Input, Tooltip } from 'antd';
import { Cpu, FileCode2, FileSearch, Lock, LogIn, Monitor, Moon, Sun, User as UserIcon, Workflow } from 'lucide-react';
import { SubmitButton } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { notify } from '@/lib/utils/notification';
import { useTheme } from '@/providers/theme/ThemeProvider';
import { authService } from './services/authService';
import styles from './Auth.module.css';

export const LoginPage: React.FC = () => {
  const router = useRouter();
  const params = useSearchParams();
  const { isDarkMode, toggleTheme } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = params.get('next');
  const target =
    next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith(ROUTES.AUTH.LOGIN)
      ? next
      : ROUTES.PROJECTS.LIST;

  const onFinish = async (v: { username: string; password: string }) => {
    setBusy(true);
    setError(null);
    try {
      const { user } = await authService.login(v.username, v.password);
      notify.success('Signed in', { description: `Welcome back, ${user.name || user.username}` });
      router.replace(target);
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg);
      notify.error('Sign in failed', { description: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.brand}>
        <div className={styles.logo}>
          <span className={styles.logoMark}>
            <Workflow size={20} strokeWidth={2} />
          </span>
          <div className={styles.logoText}>
            <span className={styles.logoTitle}>PIDORA Studio</span>
            <span className={styles.logoSub}>P&amp;ID &rarr; HMI &middot; PLC</span>
          </div>
        </div>

        <div className={styles.pitch}>
          <span className={styles.kicker}>INDUSTRIAL AUTOMATION WORKBENCH</span>
          <h1>
            From P&amp;ID to <span className={styles.highlight}>HMI screens</span>.
          </h1>
          <p>
            Parse engineering drawings, design WinCC and Movicon screens with AI, and export them with the I/O, alarm
            and HMI tag lists.
          </p>

          <div className={styles.stepsGrid}>
            <div className={styles.stepCard}>
              <div className={styles.stepHead}>
                <span className={styles.stepNum}>01</span>
                <FileSearch size={15} className={styles.stepIcon} />
              </div>
              <div className={styles.stepTitle}>P&amp;ID + MIL</div>
              <div className={styles.stepDesc}>Extract tags, equipment &amp; valves</div>
            </div>
            <div className={styles.stepCard}>
              <div className={styles.stepHead}>
                <span className={styles.stepNum}>02</span>
                <Monitor size={15} className={styles.stepIcon} />
              </div>
              <div className={styles.stepTitle}>HMI Screens</div>
              <div className={styles.stepDesc}>WinCC &amp; Movicon AI designer</div>
            </div>
            <div className={styles.stepCard}>
              <div className={styles.stepHead}>
                <span className={styles.stepNum}>03</span>
                <Cpu size={15} className={styles.stepIcon} />
              </div>
              <div className={styles.stepTitle}>Engineering lists</div>
              <div className={styles.stepDesc}>I/O, alarms &amp; HMI tags</div>
            </div>
            <div className={styles.stepCard}>
              <div className={styles.stepHead}>
                <span className={styles.stepNum}>04</span>
                <FileCode2 size={15} className={styles.stepIcon} />
              </div>
              <div className={styles.stepTitle}>Export</div>
              <div className={styles.stepDesc}>WinCC &amp; Movicon screen files</div>
            </div>
          </div>
        </div>

        <div className={styles.foot}>PIDORA Studio 2.0 &middot; P&amp;ID Intelligence &amp; Automation</div>
      </section>

      <section className={styles.formSide}>
        <div className={styles.themeToggle}>
          <Tooltip title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Button
              type="text"
              shape="circle"
              icon={isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
              onClick={toggleTheme}
              aria-label="Toggle theme"
            />
          </Tooltip>
        </div>

        <div className={styles.card}>
          <div className={styles.mobileBrand}>
            <span className={styles.logoMark}>
              <Workflow size={18} strokeWidth={2} />
            </span>
            <div className={styles.logoText}>
              <span className={styles.logoTitle}>PIDORA Studio</span>
              <span className={styles.logoSub}>P&amp;ID &rarr; HMI &middot; PLC</span>
            </div>
          </div>

          <h2>Welcome back</h2>
          <div className={styles.sub}>Sign in with the account your administrator created for you.</div>

          {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

          <Form layout="vertical" size="large" onFinish={onFinish} requiredMark={false} autoComplete="on">
            <Form.Item name="username" label="User name" rules={[{ required: true, message: 'Enter your user name' }]}>
              <Input prefix={<UserIcon size={16} />} autoFocus autoComplete="username" placeholder="e.g. admin" />
            </Form.Item>
            <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter your password' }]}>
              <Input.Password prefix={<Lock size={16} />} autoComplete="current-password" placeholder="Password" />
            </Form.Item>
            <SubmitButton htmlType="submit" block loading={busy} icon={<LogIn size={16} />}>
              Sign in
            </SubmitButton>
          </Form>

          <div className={styles.hint}>No account yet? Your administrator can add you under Users.</div>
        </div>
      </section>
    </div>
  );
};

export default LoginPage;
