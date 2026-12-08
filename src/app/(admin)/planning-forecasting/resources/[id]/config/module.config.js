import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core'
import { RESOURCE_BASE_PATH } from '../../utils/resourceApi'

export const RESOURCE_DETAIL_MODULE_CONFIG = defineModuleConfig(FEATURE_KEYS.RESOURCE_PLANNING, {
  title: 'Resource Details',
  subName: 'Planning & Forecasting',
  modelName: 'Resource',
  basePath: '/planning-forecasting/resources',
  apiBasePath: RESOURCE_BASE_PATH,
  companyParamKey: 'company_id',
  bulkUpload: false,
  recordLabel: (rec) => rec?.name || rec?.code || 'Resource',
  detailsActions: [
    DETAILS_ACTIONS.EDIT,
    DETAILS_ACTIONS.DELETE,
    DETAILS_ACTIONS.HISTORY,
  ],
})

export const RESOURCE_SKILLS_TAB = defineTabConfig(FEATURE_KEYS.RESOURCE_PLANNING, {
  key: 'resource_skills',
  label: 'Skills',
  modelName: 'Skill',
  icon: 'solar:medal-star-broken',
  parentKey: 'resource_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  searchable: false,
  defaultPageSize: 20,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  emptyText: 'No skills mapped.',
})

export const RESOURCE_RATES_TAB = defineTabConfig(FEATURE_KEYS.RESOURCE_PLANNING, {
  key: 'resource_rates',
  label: 'Rates',
  modelName: 'Rate',
  icon: 'solar:money-bag-broken',
  parentKey: 'resource_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  searchable: false,
  defaultPageSize: 20,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  emptyText: 'No rates defined.',
})

export const RESOURCE_AVAILABILITY_TAB = defineTabConfig(FEATURE_KEYS.RESOURCE_PLANNING, {
  key: 'resource_availability',
  label: 'Availability',
  modelName: 'Availability',
  icon: 'solar:calendar-broken',
  rowKey: 'date',
  parentKey: 'resource_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  searchable: false,
  defaultPageSize: 31,
  headerActions: [],
  listActions: [],
  emptyText: 'No availability data. Load a date range, or refresh from the calendar/HRM source.',
})

export default RESOURCE_DETAIL_MODULE_CONFIG
