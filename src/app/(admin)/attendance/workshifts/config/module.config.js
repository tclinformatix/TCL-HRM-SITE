import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, DELETE: LIST_DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Work Shifts
 * Master descriptor governing endpoints, permissions, actions, filters, and guidance anchors.
 */
export const WORKSHIFTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.WORKSHIFTS,
  {
    modelName: 'Work Shift',
    recordLabel: (row) => row?.name || `#${row?.id}`,
    apiBasePath: '/api/service_attendance/workshifts',
    hasDetailsPage: true,
    defaultPageSize: 10,
    guideId: 'workshifts',
    guideFilterAliases: {
      company: 'workshifts.filter.company',
      location: 'workshifts.filter.location',
      department: 'workshifts.filter.department',
    },
    filterKeys: ['location', 'department'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_DELETE, LIST_HISTORY],
    detailsActions: [EDIT, DELETE, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by name, location name, department name...',
    },
    emptyText: 'No work shifts found.',
  }
);

export default WORKSHIFTS_CONFIG;
