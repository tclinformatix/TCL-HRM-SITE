import { RESIGNATION_POLICY_CONFIG } from './module.config';

export const RESIGNATION_POLICY_DETAILS_ACTIONS = RESIGNATION_POLICY_CONFIG.detailsActions;

/**
 * Pure function to build resignation policy details sections
 *
 * @param {object} details - Policy record data
 * @returns {Array} List of section configurations
 */
export const buildResignationPolicyDetailsSections = (details = {}) => {
  const count = details?.resignation_count;

  return [
    // 1. Policy Specifications
    {
      title: 'Policy Specifications',
      titleIcon: 'solar:info-circle-broken',
      guideAnchor: 'company-resignation-policy-settings/detail.specs',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Policy Name',
          value: details?.notice_period_name,
        },
        {
          label: 'Notice Duration',
          value:
            details?.notice_period_days !== undefined && details?.notice_period_days !== null
              ? `${details.notice_period_days} Calendar Days`
              : null,
          type: 'code',
        },
        {
          label: 'Associated Company',
          value: details?.company_name,
        },
        {
          label: 'Usage in Offboarding',
          value:
            count !== undefined && count !== null
              ? `Applied to ${count} resignation ${count === 1 ? 'request' : 'requests'}`
              : null,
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
      guideAnchor: 'company-resignation-policy-settings/detail.notes',
      collapsible: true,
      defaultCollapsed: false,
      fields: [
        {
          label: 'Policy Description',
          value: details?.description?.trim() || null,
          type: 'textBlock',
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
  guideId: 'company-resignation-policy-settings/detail',
  statsGuideAnchor: 'company-resignation-policy-settings/detail.stats',

  // Declarative actions enabled for details view (Single Source of Truth)
  actions: RESIGNATION_POLICY_DETAILS_ACTIONS,

  // Direct Title resolver
  title: (record) => record?.notice_period_name,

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

  // Summary Stat Cards
  stats: [
    {
      label: 'Notice Duration',
      icon: 'solar:clock-circle-broken',
      value: (record) =>
        record?.notice_period_days !== undefined && record?.notice_period_days !== null
          ? `${record.notice_period_days} Days`
          : '—',
      variant: 'primary',
    },
    {
      label: 'Linked Resignations',
      icon: 'solar:users-group-rounded-broken',
      value: (record) => record?.resignation_count ?? 0,
      variant: 'info',
    },
    {
      label: 'Company',
      icon: 'solar:buildings-broken',
      value: (record) => record?.company_name,
      variant: 'secondary',
    },
  ],

  // Declarative Sections builder
  sections: (record) => buildResignationPolicyDetailsSections(record),
};

export const detailConfig = RESIGNATION_POLICY_DETAIL_CONFIG;
export default RESIGNATION_POLICY_DETAIL_CONFIG;
