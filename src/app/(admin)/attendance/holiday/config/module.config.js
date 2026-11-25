import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import CompanyHolidayTab from '../../company-holiday/CompanyHolidayTab';
import EmployeeSpecificHolidayTab from '../../employee-specific-holiday/EmployeeSpecificHolidayTab';

/**
 * Module Configuration: Holiday Management Hub (Archetype B)
 * Multi-CRUD tabbed hub coordinating Company Holidays and Employee Specific Holidays.
 */
export const HOLIDAY_HUB_CONFIG = defineModuleConfig(FEATURE_KEYS.HOLIDAY, {
  modelName: 'Holiday',
  title: 'Holiday Management',
  subName: 'Attendance',
  guideId: 'holiday',
});

/**
 * Declarative Tab Descriptors for CrudTabs
 * Each tab binds to its own independent RBAC feature key via `feature` + `permission`.
 */
export const HOLIDAY_TABS = [
  {
    key: 'company-holiday',
    label: 'Company Holiday',
    icon: 'solar:calendar-broken',
    guideAnchor: 'holiday.tab.company',
    feature: FEATURE_KEYS.COMPANY_HOLIDAY,
    permission: 'view',
    component: CompanyHolidayTab,
  },
  {
    key: 'employee-specific-holiday',
    label: 'Employee Specific Holiday',
    icon: 'solar:user-broken',
    guideAnchor: 'holiday.tab.employee',
    feature: FEATURE_KEYS.EMPLOYEE_SPECIFIC_HOLIDAY,
    permission: 'view',
    component: EmployeeSpecificHolidayTab,
  },
];

export default HOLIDAY_HUB_CONFIG;
