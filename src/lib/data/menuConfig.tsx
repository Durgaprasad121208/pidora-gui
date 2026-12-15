import React from 'react';
import { FolderKanban, MonitorPlay, Shapes, Users } from 'lucide-react';
import { ROUTES } from '@/constants/routes';

export interface MenuItem {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  soon?: boolean;
  adminOnly?: boolean;
}

export interface MenuSection {
  title: string;
  items: MenuItem[];
  adminOnly?: boolean;
}

const icon = (C: React.ComponentType<{ size?: number; strokeWidth?: number }>) => <C size={18} strokeWidth={1.8} />;

export const pidoraMenuSections: MenuSection[] = [
  {
    title: 'WORKSPACE',
    items: [{ key: ROUTES.PROJECTS.LIST, label: 'Projects', icon: icon(FolderKanban) }],
  },
  {
    title: 'LIBRARY & TOOLS',
    items: [
      { key: ROUTES.TOOLS.ICONS, label: 'Symbols & icons', icon: icon(Shapes) },
      { key: ROUTES.TOOLS.MOVICON_VIEWER, label: 'Movicon viewer', icon: icon(MonitorPlay) },
    ],
  },
  {
    title: 'ADMINISTRATION',
    adminOnly: true,
    items: [{ key: ROUTES.ADMIN.USERS, label: 'Users', icon: icon(Users), adminOnly: true }],
  },
];

export const findMenuItemByPath = (path?: string | null): { item?: MenuItem; section?: MenuSection } => {
  if (!path) return {};
  const p =
    path.startsWith(ROUTES.DRAWINGS.BASE) || path.startsWith(ROUTES.SCREENS.BASE) ? ROUTES.PROJECTS.LIST : path;
  for (const section of pidoraMenuSections) {
    const item = section.items.find((i) => p === i.key || p.startsWith(`${i.key}/`));
    if (item) return { item, section };
  }
  return {};
};

export default pidoraMenuSections;
