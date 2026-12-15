'use client';

/** The logged-in user for the whole app; sends signed-out users to the login page. */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Alert, Button, Form, Input, Spin } from 'antd';
import { KeyRound } from 'lucide-react';
import styles from './Auth.module.css';
import { ROUTES } from '@/constants/routes';
import { authService } from './services/authService';
import type { User } from './types';

interface AuthState {
  user: User | null;
  isAdmin: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  isAdmin: false,
  refresh: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [checked, setChecked] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setUser(await authService.me());
    } catch {
      setUser(null);
      router.replace(`${ROUTES.AUTH.LOGIN}?next=${encodeURIComponent(pathname || ROUTES.PROJECTS.LIST)}`);
    } finally {
      setChecked(true);
    }
  }, [router, pathname]);

  useEffect(() => {
    refresh();
    // check once per page load; a 401 from any later request also redirects (apiClient)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      router.replace(ROUTES.AUTH.LOGIN);
    }
  }, [router]);

  if (!checked || !user) {
    return (
      <div style={{ height: '100vh', display: 'grid', placeItems: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }
  return (
    <AuthContext.Provider value={{ user, isAdmin: user.role === 'admin', refresh, logout }}>
      {user.must_change_password ? <FirstPassword user={user} onDone={refresh} onLogout={logout} /> : children}
    </AuthContext.Provider>
  );
};

export const PASSWORD_HINT =
  'At least 10 characters with 3 of: upper case, lower case, digit, symbol – not your user name, not a Pidora@… password.';

/** First sign-in with a generated password: the user must choose their own before using the app. */
const FirstPassword: React.FC<{ user: User; onDone: () => Promise<void>; onLogout: () => Promise<void> }> = ({
  user,
  onDone,
  onLogout,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className={styles.firstWrap}>
      <div className={styles.firstCard}>
        <div className={styles.firstIcon}>
          <KeyRound size={22} color="#fff" />
        </div>
        <h2>Choose your own password</h2>
        <p className={styles.sub}>
          Welcome, {user.name}. You signed in with a temporary password – set your own to continue.
        </p>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 14 }} />}
        <Form
          layout="vertical"
          requiredMark={false}
          onFinish={async (v: { current: string; next: string }) => {
            setBusy(true);
            setError(null);
            try {
              await authService.changePassword(v.current, v.next);
              await authService.login(user.username, v.next); // the change signs out old sessions: sign in again
              await onDone();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Form.Item name="current" label="Temporary password" rules={[{ required: true }]}>
            <Input.Password autoComplete="current-password" placeholder="Pidora@…" />
          </Form.Item>
          <Form.Item name="next" label="New password" extra={PASSWORD_HINT} rules={[{ required: true, min: 10, message: 'At least 10 characters' }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="repeat"
            label="Repeat the new password"
            dependencies={['next']}
            rules={[
              { required: true },
              ({ getFieldValue }) => ({
                validator: (_, val) => (!val || val === getFieldValue('next') ? Promise.resolve() : Promise.reject(new Error('The passwords do not match'))),
              }),
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={busy}>
            Save and continue
          </Button>
          <Button type="link" block onClick={() => onLogout()} style={{ marginTop: 6 }}>
            Log out
          </Button>
        </Form>
      </div>
    </div>
  );
};

export default AuthProvider;
