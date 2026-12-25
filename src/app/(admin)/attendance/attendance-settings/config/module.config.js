import { defineModuleConfig, FEATURE_KEYS } from '@/core'

export const ATTENDANCE_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ATTENDANCE_SETTINGS,
  {
    modelName: 'Attendance Settings',
    apiBasePath: '/api/service_attendance/attendance-settings',
    queryKey: 'attendance-settings',
    guideId: 'attendance-settings',
    listPermissions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  }
);

export default ATTENDANCE_SETTINGS_CONFIG;
