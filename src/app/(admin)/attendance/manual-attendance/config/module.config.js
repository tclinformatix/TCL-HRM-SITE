import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { MODEL_HISTORY } = HEADER_ACTIONS;
const { EDIT, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Manual Attendance (Archetype A — Inline Editable Listing)
 */
export const MANUAL_ATTENDANCE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MANUAL_ATTENDANCE,
  {
    modelName: 'Manual Attendance',
    title: 'Manual Attendance',
    recordLabel: (row) =>
      row?.employee_name ? `${row.employee_name} (${row.employee_id})` : `#${row?.id ?? ''}`,
    apiBasePath: '/api/service_attendance/manual-attendance',
    guideId: 'manual-attendance',
    guideFilterAliases: {
      company: 'manual-attendance.filter.company',
      attendance_date: 'manual-attendance.filter.date',
      location: 'manual-attendance.filter.location',
      department: 'manual-attendance.filter.department',
      employee: 'manual-attendance.filter.employee',
    },
    filterKeys: ['attendance_date', 'location', 'department', 'employee', 'status'],
    defaultPageSize: 20,
    defaultCollapsedFilters: false,
    hasDetailsPage: false,
    isNavigation: false,
    alwaysDrawer: true,
    bulkUpload: 'bulk-upload',
    headerActions: [MODEL_HISTORY],
    extraPermissions: ['create'],
    listActions: [EDIT, LIST_HISTORY],
    detailsActions: [DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by employee name, id...',
    },
    emptyText: 'No employees found for the selected criteria.',
  }
);

export default MANUAL_ATTENDANCE_CONFIG;
