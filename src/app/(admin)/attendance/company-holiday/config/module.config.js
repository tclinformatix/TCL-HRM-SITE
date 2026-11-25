import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Company Holiday (Tab inside Holiday Management Hub)
 */
export const COMPANY_HOLIDAY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_HOLIDAY,
  {
    modelName: 'Company Holiday',
    title: 'Company Holiday',
    recordLabel: (row) => row?.name || (row?.id ? `#${row.id}` : 'Company Holiday'),
    apiBasePath: '/api/service_attendance/company-holiday',
    guideId: 'holiday.company',
    guideFilterAliases: {
      company: 'holiday.company.filter.company',
      location: 'holiday.company.filter.location',
    },
    filterKeys: ['location'],
    defaultPageSize: 20,
    hasDetailsPage: false,
    isNavigation: false,
    createLabel: 'Add Holiday',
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
      placeholder: 'Search by holiday name...',
    },
    emptyText: 'No company holidays found.',
  }
);

export default COMPANY_HOLIDAY_CONFIG;
