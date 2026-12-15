import React from 'react';
import { FolderKanban, MonitorPlay, Shapes } from 'lucide-react';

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
    items: [{ key: '/projects', label: 'Projects', icon: icon(FolderKanban) }],
  },
  {
    title: 'LIBRARY & TOOLS',
    items: [
      { key: '/icons', label: 'Symbols & icons', icon: icon(Shapes) },
      { key: '/movicon-viewer', label: 'Movicon viewer', icon: icon(MonitorPlay) },
    ],
  },
];

export const findMenuItemByPath = (path?: string | null): { item?: MenuItem; section?: MenuSection } => {
  if (!path) return {};
  const p = path.startsWith('/drawings') || path.startsWith('/screens') ? '/projects' : path;
  for (const section of pidoraMenuSections) {
    const item = section.items.find((i) => p === i.key || p.startsWith(`${i.key}/`));
    if (item) return { item, section };
  }
  return {};
};

export default pidoraMenuSections;
