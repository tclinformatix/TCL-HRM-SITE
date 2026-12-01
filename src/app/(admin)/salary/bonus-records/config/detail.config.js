import { StatusBadge, formatDateText, formatCurrency } from '@/core';
import { BONUS_RECORD_CONFIG } from './module.config';

/**
 * Standard details actions supported by the Bonus Records module.
 * Inherited directly from BONUS_RECORD_CONFIG.detailsActions (Single Source of Truth).
 */
export const BONUS_RECORD_DETAILS_ACTIONS = BONUS_RECORD_CONFIG.detailsActions;

/**
 * Pure function to build bonus record details section specifications from record data.
 *
 * @param {object} details - Bonus record data
 * @returns {Array} List of section configurations
 */
export const buildBonusRecordDetailsSections = (details = {}) => {
  if (!details) return [];

  const employee = details?.employee_details || {};
  const bonusType = details?.bonus_type_details || {};
  const payPeriod = details?.pay_period_details || {};
  const approvedBy = details?.approved_by_details || {};

  return [
    // 1. Employee Profile Card
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      xl: 6,
      lg: 6,
      md: 12,
      fields: [
        {
          label: 'Employee Full Name',
          value: employee.employee_full_name || details?.employee_full_name,
          xl: 12,
          lg: 12,
          md: 12,
        },
        {
          label: 'Employee ID',
          value: employee.employee_id || details?.employee,
          type: 'code',
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Company',
          value: employee.company_name || null,
          hidden: !employee.company_name,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Department',
          value: employee.department || null,
          hidden: !employee.department,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Designation',
          value: employee.designation || null,
          hidden: !employee.designation,
          xl: 6,
          lg: 6,
          md: 6,
        },
      ],
    },

    // 2. Bonus Details & Calculation Card
    {
      title: 'Bonus Details & Calculation',
      titleIcon: 'solar:calculator-minimalistic-broken',
      xl: 6,
      lg: 6,
      md: 12,
      fields: [
        {
          label: 'Bonus Name',
          value: bonusType.bonus_name,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Bonus Code',
          value: bonusType.bonus_code || null,
          type: 'code',
          hidden: !bonusType.bonus_code,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Calculation Type',
          value: bonusType.calculation_type_display || bonusType.calculation_type,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Tax Treatment',
          value: bonusType.is_taxable !== undefined ? (bonusType.is_taxable ? 'Taxable' : 'Non-Taxable') : null,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Percentage Rate',
          value: bonusType.percentage ? `${bonusType.percentage}% of Base Salary` : null,
          type: 'code',
          hidden: !bonusType.percentage,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Awarded Bonus Amount',
          value: details?.bonus_amount,
          type: 'currency',
          className: 'text-success fw-bold',
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'System Calculated Amount',
          value: details?.calculated_amount,
          type: 'currency',
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Bonus Effective Date',
          value: details?.bonus_date,
          type: 'date',
          xl: 6,
          lg: 6,
          md: 6,
        },
      ],
    },

    // 3. Pay Period Schedule Card
    {
      title: 'Pay Period Schedule',
      titleIcon: 'solar:calendar-broken',
      xl: 6,
      lg: 6,
      md: 12,
      fields: [
        {
          label: 'Period Name',
          value: payPeriod.period_name,
          xl: 12,
          lg: 12,
          md: 12,
        },
        {
          label: 'Period Start Date',
          value: payPeriod.start_date,
          type: 'date',
          hidden: !payPeriod.start_date,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Period End Date',
          value: payPeriod.end_date,
          type: 'date',
          hidden: !payPeriod.end_date,
          xl: 6,
          lg: 6,
          md: 6,
        },
      ],
    },

    // 4. Lifecycle & Audit Record Card
    {
      title: 'Lifecycle & Audit Record',
      titleIcon: 'solar:history-broken',
      xl: 6,
      lg: 6,
      md: 12,
      fields: [
        {
          label: 'Approved By',
          value:
            approvedBy.employee_full_name ||
            approvedBy.name ||
            (details?.approved_at ? 'System Admin' : null),
          hidden: !details?.approved_at && !approvedBy.employee_full_name,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Approved At',
          value: details?.approved_at,
          type: 'date',
          hidden: !details?.approved_at,
          xl: 6,
          lg: 6,
          md: 6,
        },
        {
          label: 'Remarks / Justification',
          value: details?.remarks?.trim() || null,
          hidden: !details?.remarks?.trim(),
          type: 'textBlock',
          xl: 12,
          lg: 12,
          md: 12,
        },
      ],
    },
  ];
};

/**
 * Universal Details Page Configuration for Bonus Records
 */
export const BONUS_RECORD_DETAIL_CONFIG = {
  guideId: 'bonus-records/detail',
  statsGuideAnchor: 'bonus-records/detail.stats',
  actions: BONUS_RECORD_DETAILS_ACTIONS,

  title: (record) => {
    const employeeName = record?.employee_details?.employee_full_name || record?.employee_full_name;
    const bonusName = record?.bonus_type_details?.bonus_name;
    return employeeName && bonusName ? `${employeeName} - ${bonusName}` : 'Bonus Record Details';
  },

  subtitle: (record) => {
    const employee = record?.employee_details || {};
    const payPeriod = record?.pay_period_details || {};
    const employeeId = employee.employee_id || record?.employee;
    const periodName = payPeriod.period_name;
    const companyName = employee.company_name;
    const parts = [
      'Bonus Record',
      employeeId ? `ID: ${employeeId}` : null,
      periodName ? `Period: ${periodName}` : null,
      companyName ? `Company: ${companyName}` : null,
    ].filter(Boolean);
    return parts.join(' • ');
  },

  status: (record) => record?.status,
  status_display: (record) => record?.status_display,

  stats: [
    {
      label: 'Bonus Amount',
      icon: 'solar:wallet-money-broken',
      value: (record) => formatCurrency(record?.bonus_amount),
      variant: 'success',
    },
    {
      label: 'Calculated Amount',
      icon: 'solar:calculator-minimalistic-broken',
      value: (record) => formatCurrency(record?.calculated_amount),
      variant: 'primary',
    },
    {
      label: 'Record Status',
      icon: 'solar:shield-check-broken',
      render: (record) => (
        <StatusBadge
          value={record?.status}
          status_display={record?.status_display}
        />
      ),
    },
    {
      label: 'Effective Date',
      icon: 'solar:calendar-date-broken',
      value: (record) => formatDateText(record?.bonus_date),
      variant: 'warning',
    },
  ],

  sections: (record) => buildBonusRecordDetailsSections(record),
};

export const detailConfig = BONUS_RECORD_DETAIL_CONFIG;
export default BONUS_RECORD_DETAIL_CONFIG;
