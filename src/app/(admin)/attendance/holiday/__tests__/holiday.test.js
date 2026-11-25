import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { FEATURE_KEYS } from '@/config/featuresRegistry';

import { HOLIDAY_HUB_CONFIG, HOLIDAY_TABS } from '../config/module.config';
import HolidayManagementPage from '../page';
import CompanyHolidayTab from '../../company-holiday/CompanyHolidayTab';
import EmployeeSpecificHolidayTab from '../../employee-specific-holiday/EmployeeSpecificHolidayTab';

describe('Holiday Management Hub Contracts (Archetype B)', () => {
  testModuleConfig(HOLIDAY_HUB_CONFIG);

  it('registers holiday hub metadata cleanly', () => {
    expect(HOLIDAY_HUB_CONFIG.featureName).toBe(FEATURE_KEYS.HOLIDAY);
    expect(HOLIDAY_HUB_CONFIG.title).toBe('Holiday Management');
    expect(HOLIDAY_HUB_CONFIG.guideId).toBe('holiday');
  });

  it('declares both holiday tabs with independent RBAC features and guidance anchors', () => {
    expect(HOLIDAY_TABS).toHaveLength(2);

    const [companyTab, employeeTab] = HOLIDAY_TABS;
    expect(companyTab).toMatchObject({
      key: 'company-holiday',
      label: 'Company Holiday',
      guideAnchor: 'holiday.tab.company',
      feature: FEATURE_KEYS.COMPANY_HOLIDAY,
      permission: 'view',
      component: CompanyHolidayTab,
    });
    expect(employeeTab).toMatchObject({
      key: 'employee-specific-holiday',
      label: 'Employee Specific Holiday',
      guideAnchor: 'holiday.tab.employee',
      feature: FEATURE_KEYS.EMPLOYEE_SPECIFIC_HOLIDAY,
      permission: 'view',
      component: EmployeeSpecificHolidayTab,
    });
  });

  it('exports HolidayManagementPage React component', () => {
    expect(typeof HolidayManagementPage).toBe('function');
  });
});
