import { screenService, streamChat } from '@/features/designer/services/screenService';
import { engineeringService } from '@/features/engineering/services/engineeringService';
import { projectService } from '@/features/projects/services/projectService';
import { drawingService } from '@/features/review/services/drawingService';
import { iconService } from '@/features/tools/services/iconService';

export { API_URL, apiUrl, request } from './apiClient';
export * from './types';
export { streamChat };
export { projectService, drawingService, screenService, engineeringService, iconService };

export const api = {
  ...projectService,
  ...drawingService,
  ...screenService,
  ...engineeringService,
  ...iconService,
};
