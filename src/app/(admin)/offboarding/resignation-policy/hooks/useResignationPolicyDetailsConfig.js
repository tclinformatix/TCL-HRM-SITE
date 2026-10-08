import { useMemo } from 'react';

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
 * useResignationPolicyDetailsConfig Hook
 * Declarative details section configuration for Resignation Policy.
 *
 * @param {object} params
 * @param {object} params.details - Policy details
 * @returns {object} { sections }
 */
export const useResignationPolicyDetailsConfig = ({ details = {} } = {}) => {
  const sections = useMemo(() => buildResignationPolicyDetailsSections(details), [details]);
  return { sections };
};

export default useResignationPolicyDetailsConfig;
