import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Attendance Records (Archetype A — Daily Records, Analytics, Sync, Lock & Reports)
 */
export const RECORD_ATTENDANCE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RECORD_ATTENDANCE,
  {
    modelName: 'Attendance Record',
    title: 'Attendance Records',
    recordLabel: (row) =>
      row?.employee_name ? `${row.employee_name} (${row.employee})` : `#${row?.id ?? ''}`,
    apiBasePath: '/api/service_attendance/attendance-records',
    guideId: 'record-attendance',
    guideFilterAliases: {
      company: 'record-attendance.filter.company',
      attendance_date: 'record-attendance.filter.date',
      location: 'record-attendance.filter.location',
      department: 'record-attendance.filter.department',
      status: 'record-attendance.filter.status',
    },
    filterKeys: ['attendance_date', 'location', 'department', 'status'],
    defaultPageSize: 20,
    defaultCollapsedFilters: false,
    hasDetailsPage: false,
    isNavigation: false,
    alwaysDrawer: true,
    // Header toolbar actions (Audit History, Lock/Unlock, Sync BioTime, Export Reports)
    // live inside the More Actions drawer with dedicated guidance anchors.
    headerActions: [],
    extraPermissions: [
      'update',
      'export',
      'excel_export',
      'lock_unlock_attendance',
      'audit-view',
      'audit-view-model',
    ],
    listActions: [
      {
        key: 'report',
        label: 'Employee Reports',
        icon: 'solar:document-text-broken',
        variant: 'soft-info',
        permission: 'export',
      },
      LIST_HISTORY,
    ],
    detailsActions: [DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by employee name, id...',
    },
    emptyText: 'No attendance records found.',
  }
);

export default RECORD_ATTENDANCE_CONFIG;
