import React from 'react';
import { FolderKanban, MonitorPlay, Shapes } from 'lucide-react';
import { ROUTES } from '@/constants/routes';

export interface MenuItem {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  soon?: boolean;
}

export interface MenuSection {
  title: string;
  items: MenuItem[];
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
