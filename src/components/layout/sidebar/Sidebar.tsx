'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Layout, Tooltip } from 'antd';
import { Workflow } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth/AuthProvider';
import { pidoraMenuSections } from '@/lib/data/menuConfig';
import styles from './Sidebar.module.css';

const { Sider } = Layout;

export interface SidebarProps {
  collapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
  activeKey?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed = false, onCollapse, activeKey = ROUTES.PROJECTS.LIST }) => {
  const router = useRouter();
  const { isAdmin } = useAuth();

  const visibleSections = pidoraMenuSections
    .filter((section) => !section.adminOnly || isAdmin)
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.adminOnly || isAdmin),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <Sider
      width={240}
      collapsedWidth={68}
      collapsed={collapsed}
      onCollapse={onCollapse}
      trigger={null}
      className={`${styles.sider} ${collapsed ? styles.collapsed : ''}`.trim()}
    >
      <div className={styles.logoSection}>
        <div className={styles.logoMark}>
          <Workflow size={20} strokeWidth={2} />
        </div>
        {!collapsed && (
          <div className={styles.logoText}>
            <span className={styles.logoTitle}>PIDORA Studio</span>
            <span className={styles.logoTagline}>P&amp;ID &rarr; HMI &middot; PLC</span>
          </div>
        )}
      </div>

      <div className={styles.navScrollArea}>
        {visibleSections.map((section) => (
          <div key={section.title} className={styles.sectionGroup}>
            {!collapsed && <div className={styles.sectionHeader}>{section.title}</div>}
            {section.items.map((item) => {
              const k =
                activeKey.startsWith(ROUTES.DRAWINGS.BASE) || activeKey.startsWith(ROUTES.SCREENS.BASE)
                  ? ROUTES.PROJECTS.LIST
                  : activeKey;
              const isActive = k === item.key || k.startsWith(`${item.key}/`);
              const content = (
                <div
                  key={item.key}
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                  onClick={() => router.push(item.key)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && router.push(item.key)}
                >
                  {isActive && <div className={styles.activeIndicator} />}
                  <span className={styles.navIcon}>{item.icon}</span>
                  {!collapsed && <span className={styles.navText}>{item.label}</span>}
                  {!collapsed && item.soon && <span className={styles.soonTag}>Soon</span>}
                </div>
              );
              return collapsed ? (
                <Tooltip key={item.key} title={item.label} placement="right">
                  {content}
                </Tooltip>
              ) : (
                content
              );
            })}
          </div>
        ))}
      </div>

      {!collapsed && (
        <div className={styles.bottomSection}>
          <span className={styles.versionTag}>PIDORA Studio 2.0</span>
        </div>
      )}
    </Sider>
  );
};

export default Sidebar;
