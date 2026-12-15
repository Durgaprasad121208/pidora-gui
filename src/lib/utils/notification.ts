'use client';

/**
 * Centralized notification utility (same API as asscentra-gui):
 *   import { notify } from '@/lib/utils/notification';
 *   notify.success('Saved'); notify.error('Failed', { description: '...' });
 * The antd instances are injected once by <NotificationProvider /> inside ThemeProvider.
 */
import React, { useEffect } from 'react';
import { App } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';
import type { NotificationInstance } from 'antd/es/notification/interface';

let messageApi: MessageInstance | null = null;
let notificationApi: NotificationInstance | null = null;

export function setNotifyInstances(msg: MessageInstance, ntf: NotificationInstance) {
  messageApi = msg;
  notificationApi = ntf;
}

export const NotificationProvider: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { message, notification } = App.useApp();
  useEffect(() => {
    setNotifyInstances(message, notification);
  }, [message, notification]);
  return React.createElement(React.Fragment, null, children);
};

export interface NotifyOptions {
  duration?: number;
  key?: string;
  description?: React.ReactNode;
  placement?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
}

const show = (type: 'success' | 'error' | 'warning' | 'info', title: string, opts?: NotifyOptions) => {
  notificationApi?.[type]({
    title,
    description: opts?.description,
    duration: opts?.duration ?? 3,
    key: opts?.key,
    placement: opts?.placement ?? 'bottomRight',
  });
};

export const notify = {
  success: (title: string, opts?: NotifyOptions) => show('success', title, opts),
  error: (title: string, opts?: NotifyOptions) => show('error', title, opts),
  warning: (title: string, opts?: NotifyOptions) => show('warning', title, opts),
  info: (title: string, opts?: NotifyOptions) => show('info', title, opts),
  loading(content: string, opts?: NotifyOptions) {
    messageApi?.loading({ content, duration: opts?.duration ?? 0, key: opts?.key });
  },
  destroy(key?: string) {
    messageApi?.destroy(key);
    notificationApi?.destroy(key);
  },
};

export default notify;
