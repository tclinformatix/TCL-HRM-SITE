import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const PROJECT_WORKSPACE_CONFIG = defineModuleConfig(FEATURE_KEYS.PLANNING_PROGRAM, {
  title: 'Project Workspace',
  subName: 'Planning & Forecasting',
  modelName: 'Project Workspace',
  basePath: '/planning-forecasting/projects',
  bulkUpload: false,
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  guideId: 'project-workspace',
});

export default PROJECT_WORKSPACE_CONFIG;
