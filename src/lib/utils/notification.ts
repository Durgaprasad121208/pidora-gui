'use client';

/**
 * Centralized Notification Utility
 * =================================
 * A single-source notification system for the entire application.
 *
 * Usage from any file (no hooks required):
 *   import { notify, richNotify } from '@/lib/utils/notification';
 *   notify.success('Saved!');
 *   notify.error('Failed to load data', { description: '...' });
 */

import React, { useEffect } from 'react';
import { App } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';
import type { NotificationInstance } from 'antd/es/notification/interface';

let messageApi: MessageInstance | null = null;
let notificationApi: NotificationInstance | null = null;

/** Called once from <NotificationProvider /> to wire up the antd instances. */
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
  /** Duration in seconds (default 3) */
  duration?: number;
  /** Unique key to prevent duplicate toasts */
  key?: string;
  /** Optional description below the title */
  description?: React.ReactNode;
  /** Placement on screen */
  placement?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
}

export interface RichNotifyOptions {
  /** Duration in seconds (default 3, 0 = sticky) */
  duration?: number;
  /** Unique key */
  key?: string;
  /** Placement on screen */
  placement?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
  /** Optional description below the title */
  description?: React.ReactNode;
}

export const richNotify = {
  success(title: string, opts?: RichNotifyOptions) {
    notificationApi?.success({
      title,
      description: opts?.description,
      duration: opts?.duration ?? 3,
      key: opts?.key,
      placement: opts?.placement ?? 'bottomRight',
      className: 'toast-success',
    });
  },
  error(title: string, opts?: RichNotifyOptions) {
    notificationApi?.error({
      title,
      description: opts?.description,
      duration: opts?.duration ?? 3.5,
      key: opts?.key,
      placement: opts?.placement ?? 'bottomRight',
      className: 'toast-error',
    });
  },
  warning(title: string, opts?: RichNotifyOptions) {
    notificationApi?.warning({
      title,
      description: opts?.description,
      duration: opts?.duration ?? 3,
      key: opts?.key,
      placement: opts?.placement ?? 'bottomRight',
      className: 'toast-warning',
    });
  },
  info(title: string, opts?: RichNotifyOptions) {
    notificationApi?.info({
      title,
      description: opts?.description,
      duration: opts?.duration ?? 3,
      key: opts?.key,
      placement: opts?.placement ?? 'bottomRight',
      className: 'toast-info',
    });
  },
};

export const notify = {
  success(content: string, opts?: NotifyOptions) {
    richNotify.success(content, opts);
  },
  error(content: string, opts?: NotifyOptions) {
    richNotify.error(content, opts);
  },
  warning(content: string, opts?: NotifyOptions) {
    richNotify.warning(content, opts);
  },
  info(content: string, opts?: NotifyOptions) {
    richNotify.info(content, opts);
  },
  loading(content: string, opts?: NotifyOptions) {
    messageApi?.loading({
      content,
      duration: opts?.duration ?? 0,
      key: opts?.key,
      className: 'toast-info',
    });
  },
  destroy(key?: string) {
    if (key) {
      messageApi?.destroy(key);
      notificationApi?.destroy(key);
    } else {
      messageApi?.destroy();
      notificationApi?.destroy();
    }
  },
};

export default notify;
