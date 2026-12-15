'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Badge, Button, Tooltip } from 'antd';
import { Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { useTheme } from '@/providers/theme/ThemeProvider';
import { findMenuItemByPath } from '@/lib/data/menuConfig';
import { api } from '@/lib/api';
import styles from './Header.module.css';

export interface HeaderProps {
  collapsed?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ collapsed = false, onToggleSidebar }) => {
  const pathname = usePathname();
  const { isDarkMode, toggleTheme } = useTheme();
  const { item, section } = findMenuItemByPath(pathname);
  const [backendUp, setBackendUp] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    const check = () =>
      api
        .health()
        .then((h) => alive && setBackendUp(h.mongo))
        .catch(() => alive && setBackendUp(false));
    check();
    const id = setInterval(check, 30000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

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
        <Tooltip title={backendUp === null ? 'Checking backend…' : backendUp ? 'Backend connected' : 'Backend or MongoDB not reachable – run START_STUDIO.bat'}>
          <span className={styles.status}>
            <Badge status={backendUp === null ? 'processing' : backendUp ? 'success' : 'error'} />
            <span>Backend</span>
          </span>
        </Tooltip>
        <Tooltip title={isDarkMode ? 'Light mode' : 'Dark mode'}>
          <Button
            type="text"
            className={styles.iconBtn}
            icon={isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
            onClick={toggleTheme}
            aria-label="Toggle theme"
          />
        </Tooltip>
      </div>
    </header>
  );
};

export default Header;
