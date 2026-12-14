import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core'
import { CALENDAR_BASE_PATH } from '../utils/calendarApi'

export const CALENDAR_CONFIG = defineModuleConfig(FEATURE_KEYS.PLANNING_CALENDAR, {
  title: 'Calendars',
  subName: 'Planning & Forecasting',
  modelName: 'Calendar',
  basePath: '/planning-forecasting/calendars',
  apiBasePath: CALENDAR_BASE_PATH,
  companyParamKey: 'company_id',
  defaultPageSize: 10,
  bulkUpload: false,
  filterKeys: ['erp_pf_calendar_type'],
  recordLabel: (row) => row?.name || 'Calendar',
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [
    LIST_ACTIONS.VIEW,
    LIST_ACTIONS.EDIT,
    LIST_ACTIONS.DELETE,
    LIST_ACTIONS.HISTORY,
  ],
  detailsActions: [
    DETAILS_ACTIONS.EDIT,
    DETAILS_ACTIONS.DELETE,
    DETAILS_ACTIONS.HISTORY,
  ],
  searchPlaceholder: 'Search calendars by name...',
  emptyText: 'No Calendars Found.',
  selectCompanyText: 'Select A Company To Load Calendars.',
})

export const CALENDAR_HOLIDAYS_TAB = defineTabConfig(FEATURE_KEYS.PLANNING_CALENDAR, {
  key: 'calendar_holidays',
  label: 'Holidays',
  modelName: 'Holiday',
  icon: 'solar:confetti-broken',
  parentKey: 'calendar_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  searchable: false,
  defaultPageSize: 20,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  emptyText: 'No holidays yet. Add them or import from HRM.',
})

export const CALENDAR_SHIFTS_TAB = defineTabConfig(FEATURE_KEYS.PLANNING_CALENDAR, {
  key: 'calendar_shifts',
  label: 'Shifts',
  modelName: 'Shift',
  icon: 'solar:clock-circle-broken',
  parentKey: 'calendar_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  searchable: false,
  defaultPageSize: 20,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  emptyText: 'No shifts defined.',
})

export default CALENDAR_CONFIG
