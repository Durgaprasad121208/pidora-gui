/**
 * Centralized API Endpoints for PIDORA Studio
 */

export const API_ENDPOINTS = {
  HEALTH: '/api/health',

  AUTH: {
    LOGIN: '/api/auth/login',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    CHANGE_PASSWORD: '/api/auth/change-password',
  },

  USERS: {
    BASE: '/api/users',
    BY_ID: (id: string) => `/api/users/${id}`,
  },

  PROJECTS: {
    BASE: '/api/projects',
    BY_ID: (id: string) => `/api/projects/${id}`,
    DRAWINGS: (projectId: string) => `/api/projects/${projectId}/drawings`,
  },

  DRAWINGS: {
    BY_ID: (id: string) => `/api/drawings/${id}`,
    ITEMS: (id: string) => `/api/drawings/${id}/items`,
    REGENERATE: (id: string) => `/api/drawings/${id}/regenerate`,
    PAGE: (id: string, page: number) => `/api/drawings/${id}/page/${page}.png`,
    EXPORT: (id: string, platform: string) => `/api/drawings/${id}/export/${platform}`,
    REPORT: (id: string) => `/api/drawings/${id}/report.html`,
    SCREENS: (id: string) => `/api/drawings/${id}/screens`,
    SCREEN_FROM_IMAGE: (id: string) => `/api/drawings/${id}/screens/from-image`,
    AUTO_ICONS: (id: string) => `/api/drawings/${id}/auto-icons`,
    AUTO_ICONS_CHOOSE: (id: string) => `/api/drawings/${id}/auto-icons/choose`,
    ENGINEERING: {
      BASE: (id: string) => `/api/drawings/${id}/engineering`,
      DEVICE: (id: string, tag: string) => `/api/drawings/${id}/engineering/devices/${encodeURIComponent(tag)}`,
      LOGIC: (id: string) => `/api/drawings/${id}/engineering/logic`,
      PROPOSE_LOOPS: (id: string) => `/api/drawings/${id}/engineering/loops/propose`,
      DRAFT_INTERLOCKS: (id: string) => `/api/drawings/${id}/engineering/interlocks/draft`,
      DRAFT_SEQUENCES: (id: string) => `/api/drawings/${id}/engineering/sequences/draft`,
      LISTS: (id: string) => `/api/drawings/${id}/engineering/lists.xlsx`,
      PLC: (id: string) => `/api/drawings/${id}/engineering/plc.zip`,
      CODE: (id: string, kind: 'scl' | 'ob' | 'plcopen') => `/api/drawings/${id}/engineering/code/${kind}`,
      CONTROL_PHILOSOPHY: (id: string) => `/api/drawings/${id}/engineering/control-philosophy`,
      LADDER: (id: string) => `/api/drawings/${id}/engineering/ladder`,
      LADDER_ZIP: (id: string) => `/api/drawings/${id}/engineering/ladder.zip`,
      LADDER_BLOCK: (id: string, block: string) => `/api/drawings/${id}/engineering/ladder/${block}.xml`,
      AI: (id: string) => `/api/drawings/${id}/engineering/ai`,
    },
  },

  SCREENS: {
    BY_ID: (id: string) => `/api/screens/${id}`,
    OPS: (id: string) => `/api/screens/${id}/ops`,
    UNDO: (id: string) => `/api/screens/${id}/undo`,
    VERSIONS: (id: string) => `/api/screens/${id}/versions`,
    CHAT: (id: string) => `/api/screens/${id}/chat`,
    PREVIEW: (id: string, platform: string, version: number) =>
      `/api/screens/${id}/preview.svg?platform=${platform}&v=${version}`,
    EXPORT_MOVSCR: (id: string) => `/api/screens/${id}/export.movscr`,
    ADOPT: (id: string) => `/api/screens/${id}/adopt`,
  },

  ICONS: {
    GENERATE: '/api/icons/generate',
    GENERATED: '/api/icons/generated',
    DELETE_GENERATED: (id: string) => `/api/icons/gen/${id}`,
  },

  CHAT_IMAGES: (name: string) => `/api/chat-images/${name}`,
} as const;

export default API_ENDPOINTS;
