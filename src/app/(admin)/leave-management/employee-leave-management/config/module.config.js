import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { PERMISSIONS, HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, CANCEL, EXPORT, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

export const EMPLOYEE_LEAVE_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_LEAVE_MANAGEMENT,
  {
    modelName: 'Leave Request',
    recordLabel: (row) =>
      row?.employee?.employee_full_name
        ? `${row.employee.employee_full_name} (${row.employee.employee_id}) - ${row.leave_policy?.leave_type || 'Leave'}`
        : `#${row?.id}`,
    apiBasePath: '/api/service_leave_management/leave-management',
    guideId: 'employee-leave-management',
    guideFilterAliases: { leave_policy: 'policy' },
    filterKeys: ['location', 'employee', 'leave_policy', 'status', 'start_date', 'end_date'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, CANCEL, EXPORT, DETAIL_HISTORY],
    extraPermissions: [PERMISSIONS.EXPORT, 'bulk', PERMISSIONS.APPROVE, PERMISSIONS.REJECT],
    search: {
      param: 'search',
      placeholder: 'Search by name / employee ID / location / department / designation...',
    },
    emptyText: 'No leave requests found.',
  }
);

export default EMPLOYEE_LEAVE_MANAGEMENT_CONFIG;
