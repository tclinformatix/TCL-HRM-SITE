import React from 'react';
import {
  formatDateText,
  formatCurrency,
  StatusBadge,
} from '@/core';
import { MY_INVESTMENT_CONFIG } from './module.config';

export const MY_INVESTMENT_DETAILS_ACTIONS = MY_INVESTMENT_CONFIG.detailsActions;

/**
 * Pure function to build investment request details section configurations.
 *
 * @param {object} details - Investment record details
 * @returns {Array} List of section configurations for DetailsGrid
 */
export const buildMyInvestmentRequestDetailsSections = (details = {}) => {
  const employee = details?.employee_details;
  const sections = [];

  // 1. Investment Overview & Terms Card
  sections.push({
    title: 'Investment Overview & Terms',
    titleIcon: 'solar:wallet-money-broken',
    guideAnchor: 'employee-investment-request/detail.overview',
    collapsible: true,
    defaultCollapsed: false,
    fields: [
      {
        label: 'Declaration Status',
        value: details?.declaration_status_display || details?.status_display,
        type: 'status',
      },
      {
        label: 'Investment Type',
        value: details?.investment_type_display,
      },
      {
        label: 'Fiscal Year',
        value: details?.fiscal_year,
        type: 'code',
      },
      {
        label: 'Investment Amount',
        value: details?.investment_amount,
        type: 'currency',
      },
      {
        label: 'Investment Date',
        value: details?.investment_date,
        type: 'date',
      },
      ...(details?.maturity_date
        ? [
            {
              label: 'Maturity Date',
              value: details.maturity_date,
              type: 'date',
            },
          ]
        : []),
      {
        label: 'Declaration Date',
        value: details?.declaration_date,
        type: 'date',
      },
      {
        label: 'Days to Maturity',
        value:
          details?.days_to_maturity !== null && details?.days_to_maturity !== undefined
            ? `${details.days_to_maturity} Days`
            : null,
        type: 'code',
      },
      {
        label: 'Maturity Status',
        value: details?.is_matured ? 'Matured' : 'Active',
        type: 'badge',
        badgeBg: details?.is_matured ? 'success' : 'primary',
      },
    ],
  });

  // 2. Employee Profile Card (if returned by backend)
  if (employee?.employee_full_name || employee?.employee_id) {
    sections.push({
      title: 'Employee Information',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-investment-request/detail.profile',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        { label: 'Employee ID', value: employee?.employee_id, type: 'code' },
        { label: 'Employee Name', value: employee?.employee_full_name },
        {
          label: 'Department',
          value: employee?.employee_department_name,
        },
        {
          label: 'Designation',
          value: employee?.employee_designation_name,
        },
        {
          label: 'Employment Status',
          value: employee?.employee_status,
          type: 'badge',
          badgeBg: 'info',
        },
        {
          label: 'Declaration Origin',
          value: details?.created_by_hr ? 'Declared by HR' : 'Employee Self-Service',
        },
      ],
    });
  }

  // 3. Statement & Supporting Document Card
  if (details?.investment_description || details?.investment_document) {
    sections.push({
      title: 'Statement & Supporting Documentation',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: 'employee-investment-request/detail.statement',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Investment Description',
          value: details?.investment_description,
          type: 'textBlock',
          hidden: !details?.investment_description,
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Supporting Document',
          value: details?.investment_document,
          type: 'download',
          fileName: `investment_doc_${details?.fiscal_year || 'request'}_${details?.id || 'file'}.pdf`,
          buttonLabel: 'Download Supporting Document',
          hidden: !details?.investment_document,
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
      ].filter((f) => !f.hidden),
    });
  }

  return sections;
};

/**
 * Universal Details Page Configuration for My Investment Requests
 */
export const MY_INVESTMENT_DETAIL_CONFIG = {
  guideId: 'employee-investment-request/detail',
  statsGuideAnchor: 'employee-investment-request/detail.stats',

  // Declarative actions enabled for details view (Single Source of Truth)
  actions: MY_INVESTMENT_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => `My Investment Request - ${record?.investment_type_display || 'Investment Request'}`,

  // Direct Subtitle resolver
  subtitle: (record) => {
    const year = record?.fiscal_year;
    const date = record?.declaration_date ? formatDateText(record.declaration_date) : '';
    return year && date ? `Fiscal Year: ${year} | Declared: ${date}` : (year ? `Fiscal Year: ${year}` : '');
  },

  // Direct Status resolver
  status: (record) => record?.declaration_status_display || record?.status_display,
  status_display: (record) => record?.declaration_status_display || record?.status_display,

  // Summary Stat Cards
  stats: [
    {
      label: 'Investment Amount',
      icon: 'solar:dollar-broken',
      value: (record) => formatCurrency(record?.investment_amount),
      variant: 'primary',
    },
    {
      label: 'Fiscal Year',
      icon: 'solar:calendar-mark-broken',
      value: (record) => record?.fiscal_year,
      variant: 'warning',
    },
    {
      label: 'Maturity Status',
      icon: 'solar:hourglass-broken',
      value: (record) => (record?.is_matured ? 'Matured' : 'Active'),
      variant: (record) => (record?.is_matured ? 'success' : 'info'),
    },
    {
      label: 'Declaration Status',
      icon: 'solar:check-circle-broken',
      render: (record) => (
        <StatusBadge value={record?.declaration_status_display || record?.status_display} />
      ),
    },
  ],

  // Declarative Details Sections Schema
  sections: (record) => buildMyInvestmentRequestDetailsSections(record),
};

export const detailConfig = MY_INVESTMENT_DETAIL_CONFIG;
export default MY_INVESTMENT_DETAIL_CONFIG;
