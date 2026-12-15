'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Layout } from 'antd';
import { ROUTES } from '@/constants/routes';
import { Header } from './header/Header';
import { Sidebar } from './sidebar/Sidebar';
import styles from './MainLayout.module.css';

const { Content } = Layout;

export interface MainLayoutProps {
  children: React.ReactNode;
  defaultCollapsed?: boolean;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children, defaultCollapsed = false }) => {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <Layout className={styles.mainLayout}>
      <Sidebar collapsed={collapsed} onCollapse={setCollapsed} activeKey={pathname || ROUTES.PROJECTS.LIST} />
      <Layout className={styles.contentLayout}>
        <Header collapsed={collapsed} onToggleSidebar={() => setCollapsed((c) => !c)} />
        <Content className={styles.mainContent}>{children}</Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
