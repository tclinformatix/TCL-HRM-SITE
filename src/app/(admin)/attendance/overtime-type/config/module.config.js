import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Overtime Type (Tab inside Overtime Hub)
 */
export const OVERTIME_TYPE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.OVERTIME_TYPE,
  {
    modelName: 'Overtime Type',
    title: 'Overtime Type',
    recordLabel: (row) => row?.overtime_name || (row?.id ? `#${row.id}` : 'Overtime Type'),
    apiBasePath: '/api/service_attendance/overtime-type',
    guideId: 'overtime.type',
    formGuideId: 'overtime.type.form',
    guideFilterAliases: {
      company: 'overtime.type.filter.company',
    },
    filterKeys: [],
    defaultPageSize: 20,
    hasDetailsPage: false,
    isNavigation: false,
    createLabel: 'Add Overtime Type',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      { key: VIEW, isNavigation: false },
      EDIT,
      DELETE,
      LIST_HISTORY,
    ],
    detailsActions: [DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by overtime name, overtime code...',
    },
    emptyText: 'No overtime types found.',
  }
);

export default OVERTIME_TYPE_CONFIG;
