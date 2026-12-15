'use client';

import React, { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, Button, Dropdown, Form, Input, Modal, Tag, Tooltip } from 'antd';
import { KeyRound, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Sun, Users } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { PASSWORD_HINT, useAuth } from '@/features/auth/AuthProvider';
import { authService } from '@/features/auth/services/authService';
import { notify } from '@/lib/utils/notification';
import { useTheme } from '@/providers/theme/ThemeProvider';
import { findMenuItemByPath } from '@/lib/data/menuConfig';
import styles from './Header.module.css';

export interface HeaderProps {
  collapsed?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ collapsed = false, onToggleSidebar }) => {
  const pathname = usePathname();
  const { isDarkMode, toggleTheme } = useTheme();
  const { item, section } = findMenuItemByPath(pathname);
  const router = useRouter();
  const { user, isAdmin, logout } = useAuth();
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm] = Form.useForm();

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Button
          type="text"
          className={styles.iconBtn}
          icon={collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        />
        <div className={styles.breadcrumb}>
          {section && <span className={styles.crumbSection}>{section.title}</span>}
          {item && <span className={styles.crumbSep}>/</span>}
          {item && <span className={styles.crumbItem}>{item.label}</span>}
        </div>
      </div>
      <div className={styles.right}>
        <Tooltip title={isDarkMode ? 'Light mode' : 'Dark mode'}>
          <Button
            type="text"
            className={styles.iconBtn}
            icon={isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
            onClick={toggleTheme}
            aria-label="Toggle theme"
          />
        </Tooltip>
        {user && (
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: 'who',
                  disabled: true,
                  label: (
                    <div style={{ lineHeight: 1.4 }}>
                      <b>{user.name}</b>
                      <div style={{ fontSize: 12, opacity: 0.7 }}>
                        {user.username} · <Tag color={user.role === 'admin' ? 'purple' : 'blue'}>{user.role}</Tag>
                      </div>
                    </div>
                  ),
                },
                { type: 'divider' },
                { key: 'pw', icon: <KeyRound size={14} />, label: 'Change password', onClick: () => setPwOpen(true) },
                ...(isAdmin
                  ? [{ key: 'users', icon: <Users size={14} />, label: 'Manage users', onClick: () => router.push(ROUTES.ADMIN.USERS) }]
                  : []),
                { type: 'divider' },
                { key: 'out', icon: <LogOut size={14} />, label: 'Log out', danger: true, onClick: () => logout() },
              ],
            }}
          >
            <Button type="text" className={styles.iconBtn} aria-label="Account">
              <Avatar size={26} style={{ background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }}>
                {user.name.slice(0, 1).toUpperCase()}
              </Avatar>
            </Button>
          </Dropdown>
        )}
      </div>
      <Modal
        open={pwOpen}
        title="Change password"
        okText="Change"
        onCancel={() => setPwOpen(false)}
        onOk={() => pwForm.submit()}
        destroyOnHidden
      >
        <Form
          form={pwForm}
          layout="vertical"
          onFinish={async (v) => {
            try {
              await authService.changePassword(v.current, v.next);
              await authService.login(user!.username, v.next); // keep this session; other sessions are signed out
              notify.success('Password changed – other sessions were signed out');
              setPwOpen(false);
            } catch (e) {
              notify.error('Could not change the password', { description: (e as Error).message });
            }
          }}
        >
          <Form.Item name="current" label="Current password" rules={[{ required: true }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Form.Item name="next" label="New password" extra={PASSWORD_HINT} rules={[{ required: true, min: 10, message: 'At least 10 characters' }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
        </Form>
      </Modal>
    </header>
  );
};

export default Header;
