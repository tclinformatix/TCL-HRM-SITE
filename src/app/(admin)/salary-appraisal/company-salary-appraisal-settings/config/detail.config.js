import { getMonthName } from '../utils/companySalaryAppraisalSettingsApi';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from './module.config';

export const COMPANY_SALARY_APPRAISAL_SETTINGS_DETAILS_ACTIONS =
  COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.detailsActions;

/**
 * Detail Page Configuration: Company Salary Appraisal Settings
 *
 * Single source of truth for details page behavior.
 * Clean, direct field access without defensive fallback ladders.
 */
export const COMPANY_SALARY_APPRAISAL_SETTINGS_DETAIL_CONFIG = {
  guideId: 'company-salary-appraisal-settings/detail',

  // Actions covered by the details page (Single Source of Truth)
  actions: COMPANY_SALARY_APPRAISAL_SETTINGS_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => record?.company_details?.name,

  // Direct Subtitle resolver
  subtitle: (record) =>
    record ? `Policy: ${record.policy}% • Schedule: Day ${record.date} of ${getMonthName(record.month)}` : '',

  // Declarative Details Sections Schema
  sections: (record) => {
    if (!record) return [];
    const { company_details, policy, date, month } = record;

    return [
      {
        title: 'Appraisal Policy & Schedule',
        titleIcon: 'solar:settings-minimalistic-broken',
        guideAnchor: 'company-salary-appraisal-settings/detail.policy',
        collapsible: true,
        defaultCollapsed: false,
        fields: [
          {
            label: 'Company',
            value: company_details?.name,
          },
          {
            label: 'Appraisal Policy',
            value: `${policy}%`,
            type: 'badge',
            badgeBg: 'primary',
          },
          {
            label: 'Execution Schedule',
            value: `Day ${date} of ${getMonthName(month)}`,
          },
        ],
      },
    ];
  },
};

export const detailConfig = COMPANY_SALARY_APPRAISAL_SETTINGS_DETAIL_CONFIG;
export default COMPANY_SALARY_APPRAISAL_SETTINGS_DETAIL_CONFIG;
