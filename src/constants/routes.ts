/**
 * Centralized Frontend Route Constants
 */
export const ROUTES = {
  ROOT: '/',

  PROJECTS: {
    LIST: '/projects',
    DETAIL: (id: string) => `/projects/${id}`,
  },

  DRAWINGS: {
    BASE: '/drawings',
    REVIEW: (id: string) => `/drawings/${id}`,
    ENGINEERING: (id: string) => `/drawings/${id}/engineering`,
  },

  SCREENS: {
    BASE: '/screens',
    DESIGNER: (id: string) => `/screens/${id}`,
  },

  TOOLS: {
    ICONS: '/icons',
    MOVICON_VIEWER: '/movicon-viewer',
  },
} as const;

export default ROUTES;
