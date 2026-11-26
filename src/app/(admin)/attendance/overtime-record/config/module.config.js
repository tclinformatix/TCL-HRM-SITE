import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT: LIST_EDIT, DELETE: LIST_DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Overtime Record (Tab inside Overtime Hub + [id] Details Page)
 */
export const OVERTIME_RECORD_CONFIG = defineModuleConfig(
  FEATURE_KEYS.OVERTIME_RECORD,
  {
    modelName: 'Overtime Record',
    title: 'Overtime Record',
    basePath: '/attendance/overtime-record',
    detailsFallbackUrl: '/attendance/overtime?tab=overtime-record',
    recordLabel: (row) =>
      row?.employee_name
        ? `${row.employee_name} (${row.overtime_date || `#${row.id}`})`
        : `#${row?.id ?? ''}`,
    apiBasePath: '/api/service_attendance/overtime-record',
    guideId: 'overtime.record',
    formGuideId: 'overtime.record.form',
    guideFilterAliases: {
      company: 'overtime.record.filter.company',
      overtime_type: 'overtime.record.filter.type',
      employee: 'overtime.record.filter.employee',
      overtime_status: 'overtime.record.filter.status',
    },
    filterKeys: ['overtime_type', 'employee', 'overtime_status'],
    defaultPageSize: 20,
    hasDetailsPage: true,
    createLabel: 'Add Overtime Record',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      VIEW,
      {
        key: LIST_EDIT,
        visibleWhen: (row) =>
          row?.can_update !== undefined ? Boolean(row.can_update) : row?.status !== 'PAID',
      },
      {
        key: LIST_DELETE,
        visibleWhen: (row) => row?.status === 'PENDING',
      },
      LIST_HISTORY,
    ],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    detailsExtraPermissions: ['approve'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name, id, overtime type, code...',
    },
    emptyText: 'No overtime records found.',
  }
);

export default OVERTIME_RECORD_CONFIG;
