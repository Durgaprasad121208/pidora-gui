'use client';

import React from 'react';
import { Drawer, DrawerProps, Grid } from 'antd';
import styles from './FloatingDrawer.module.css';

const { useBreakpoint } = Grid;

export interface FloatingDrawerProps extends DrawerProps {
  size?: number | 'default' | 'large';
}

export const FloatingDrawer: React.FC<FloatingDrawerProps> = ({
  size = 460,
  classNames,
  children,
  ...rest
}) => {
  const screens = useBreakpoint();
  const isMobile = screens.sm === false;

  const resolvedClassNames =
    typeof classNames === 'object' && classNames !== null ? classNames : {};

  return (
    <Drawer
      placement="right"
      size={isMobile ? '100%' : size}
      classNames={{
        ...resolvedClassNames,
        wrapper: [styles.floatingWrapper, resolvedClassNames.wrapper]
          .filter(Boolean)
          .join(' '),
        section: [styles.floatingContent, resolvedClassNames.section]
          .filter(Boolean)
          .join(' '),
        header: [styles.floatingHeader, resolvedClassNames.header]
          .filter(Boolean)
          .join(' '),
        body: [styles.floatingBody, resolvedClassNames.body]
          .filter(Boolean)
          .join(' '),
        footer: [styles.floatingFooter, resolvedClassNames.footer]
          .filter(Boolean)
          .join(' '),
      }}
      {...rest}
    >
      {children}
    </Drawer>
  );
};

export default FloatingDrawer;
