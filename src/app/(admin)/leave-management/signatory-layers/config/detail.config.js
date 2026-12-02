import React from 'react';
import { formatDateText, AppBadge } from '@/core';
import { SIGNATORY_LAYERS_CONFIG } from './module.config';

/**
 * Single source of truth for Details Actions.
 */
export const SIGNATORY_LAYERS_DETAILS_ACTIONS = SIGNATORY_LAYERS_CONFIG.detailsActions;

/**
 * Detail view configuration for Leave Signatory Layers.
 * Governs header KPIs, details actions, and information sections.
 */
export const signatoryLayerDetailConfig = {
  guideId: 'leave-signatory-layers/detail',
  statsGuideAnchor: 'leave-signatory-layers/detail.stats',
  title: (record) =>
    record?.signatory_layer
      ? `Layer ${record.signatory_layer} (${record?.company_leave_policy?.leave_type || 'Policy'})`
      : 'Signatory Layer Details',
  subtitle: (record) => record?.signatory_location?.name || '',
  actions: SIGNATORY_LAYERS_DETAILS_ACTIONS,

  stats: [
    {
      label: 'Leave Policy',
      icon: 'solar:document-text-broken',
      value: (record) => record?.company_leave_policy?.leave_type || '—',
      variant: 'primary',
    },
    {
      label: 'Layer Level',
      icon: 'solar:layers-minimalistic-broken',
      value: (record) => (record?.signatory_layer ? `Layer ${record.signatory_layer}` : '—'),
      variant: 'info',
    },
    {
      label: 'Location',
      icon: 'solar:map-point-broken',
      value: (record) => record?.signatory_location?.name || '—',
      variant: 'secondary',
    },
    {
      label: 'Assigned Signatories',
      icon: 'solar:users-group-two-rounded-broken',
      value: (record) => `${record?.signatories?.length ?? 0} Assigned`,
      variant: 'success',
    },
  ],

  sections: [
    {
      title: 'Configuration Overview',
      guideAnchor: 'leave-signatory-layers/detail.overview',
      icon: 'solar:tuning-broken',
      fields: [
        {
          label: 'Leave Policy',
          key: 'company_leave_policy.leave_type',
          value: (record) => record?.company_leave_policy?.leave_type || '—',
          col: 3,
        },
        {
          label: 'Signatory Layer',
          key: 'signatory_layer',
          render: (val) => (
            <AppBadge variant="primary" size="md">
              Layer {val}
            </AppBadge>
          ),
          col: 3,
        },
        {
          label: 'Signatory Location',
          key: 'signatory_location.name',
          value: (record) => record?.signatory_location?.name || '—',
          col: 3,
        },
        {
          label: 'Signatory Department',
          key: 'signatory_department.name',
          value: (record) => record?.signatory_department?.name || 'All Departments / Unassigned',
          col: 3,
        },
      ],
    },
    {
      title: 'Workflow Audit & Timestamps',
      guideAnchor: 'leave-signatory-layers/detail.audit',
      icon: 'solar:history-broken',
      fields: [
        {
          label: 'Total Signatories',
          key: 'signatories_count',
          value: (record) =>
            `${record?.signatories?.length ?? 0} ${
              record?.signatories?.length === 1 ? 'Signatory' : 'Signatories'
            }`,
          col: 3,
        },
        {
          label: 'Created At',
          key: 'created_at',
          render: (val) => formatDateText(val),
          col: 3,
        },
        {
          label: 'Last Updated At',
          key: 'updated_at',
          render: (val) => formatDateText(val),
          col: 3,
        },
      ],
    },
  ],
};

export default signatoryLayerDetailConfig;
