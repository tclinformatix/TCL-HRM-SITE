import { DETAILS_ACTIONS } from '@/core';

const { EDIT, DELETE, HISTORY } = DETAILS_ACTIONS;

/**
 * Pure function to build resignation policy details sections
 *
 * @param {object} details - Policy record data
 * @returns {Array} List of section configurations
 */
export const buildResignationPolicyDetailsSections = (details = {}) => {
  const count = Number(details?.resignation_count) || 0;

  return [
    // 1. Policy Specifications
    {
      title: 'Policy Specifications',
      titleIcon: 'solar:info-circle-broken',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Policy Name',
          value: details?.notice_period_name || '—',
        },
        {
          label: 'Notice Duration',
          value:
            details?.notice_period_days !== undefined && details?.notice_period_days !== null
              ? `${details.notice_period_days} Calendar Days`
              : '—',
          type: 'code',
        },
        {
          label: 'Associated Company',
          value: details?.company_name || '—',
        },
        {
          label: 'Usage in Offboarding',
          value:
            count > 0
              ? `Applied to ${count} resignation ${count === 1 ? 'request' : 'requests'}`
              : 'Not currently assigned to any resignation request',
          type: 'badge',
          badgeBg: count > 0 ? 'info' : 'secondary',
        },
        {
          label: 'Date Created',
          value: details?.created_at,
          type: 'date',
        },
        {
          label: 'Last Updated',
          value: details?.updated_at,
          type: 'date',
        },
      ],
    },

    // 2. Policy Notes & Guidelines
    {
      title: 'Policy Notes & Guidelines',
      titleIcon: 'solar:notes-broken',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Policy Description',
          value: details?.description,
          type: 'textBlock',
          placeholder: 'No special notes or terms specified for this notice period policy.',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
      ],
    },
  ];
};

/**
 * Universal Details Page Configuration for Resignation Policy
 */
export const RESIGNATION_POLICY_DETAIL_CONFIG = {
  // Declarative actions enabled for details view
  actions: [EDIT, DELETE, HISTORY],

  // Direct Title resolver
  title: (record) => record?.notice_period_name || 'Resignation Policy',

  // Direct Subtitle resolver
  subtitle: (record) => {
    const comp = record?.company_name;
    const days =
      record?.notice_period_days !== undefined && record?.notice_period_days !== null
        ? `${record.notice_period_days} Days Notice`
        : null;
    const parts = [comp, days].filter(Boolean).join(' • ');
    return parts ? `Resignation Policy • ${parts}` : 'Resignation Policy';
  },

  // Declarative Sections builder
  sections: (record) => buildResignationPolicyDetailsSections(record),
};

export const detailConfig = RESIGNATION_POLICY_DETAIL_CONFIG;
export default RESIGNATION_POLICY_DETAIL_CONFIG;
