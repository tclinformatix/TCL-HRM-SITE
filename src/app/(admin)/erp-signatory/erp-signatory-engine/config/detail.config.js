import React from 'react';
import { DETAILS_ACTIONS } from '@/core';
import AppBadge from '@/components/ui/AppBadge';
import { formatTimeLimitDisplay } from '../utils/signatoryEngineApi';

const RULE_FLAGS = [
  {
    key: 'allow_project_manager_override',
    label: 'Project Manager Override',
    description: 'Allows the Project Manager to override pending approvals.',
  },
  {
    key: 'allow_project_manager_first_signatory',
    label: 'Project Manager as 1st Signatory',
    description: 'Inserts the Project Manager ahead of engine layers.',
  },
  {
    key: 'allow_line_manager_first_signatory',
    label: 'Line Manager as 1st Signatory',
    description: 'Routes first to the requester’s Line Manager.',
  },
  {
    key: 'allow_department_head_first_signatory',
    label: 'Department Head as 1st Signatory',
    description: 'Routes first to the requester’s Department Head.',
  },
  {
    key: 'allow_roles_to_override',
    label: 'Role-Based Override',
    description: 'Allows authorized override roles to bypass sequential layers.',
  },
  {
    key: 'allow_project_signatory',
    label: 'Project-Specific Signatories',
    description: 'Uses project-configured signatories alongside engine layers.',
  },
];

const renderRuleBadge = (enabled) => (
  <AppBadge variant={enabled ? 'success' : 'secondary'} size="sm">
    {enabled ? 'Enabled' : 'Disabled'}
  </AppBadge>
);

export const SIGNATORY_ENGINE_DETAIL_CONFIG = {
  guideId: 'erp-signatory-engine/detail',
  statsGuideAnchor: 'erp-signatory-engine/detail.stats',
  fallbackUrl: '/erp-signatory/erp-signatory-engine',
  title: (record) => record?.name || 'Signatory Engine',
  subtitle: (record) =>
    [record?.company_name, record?.location_name || 'All Locations'].filter(Boolean).join(' • '),
  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),
  status_display: (record) => (record?.is_active ? 'Active' : 'Inactive'),
  actions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],

  stats: (record) => {
    const enabledRules = RULE_FLAGS.filter((rule) => Boolean(record?.[rule.key])).length;
    return [
      {
        label: 'Task Type',
        value: record?.task_type || '—',
        sub: 'Bound approval workflow',
        icon: 'solar:document-text-broken',
        variant: 'primary',
      },
      {
        label: 'Engine Status',
        value: record?.is_active ? 'Active' : 'Inactive',
        sub: record?.is_active ? 'Enforcing approvals' : 'Paused',
        icon: 'solar:shield-check-broken',
        variant: record?.is_active ? 'success' : 'secondary',
      },
      {
        label: 'Time Limit',
        value: record?.allow_time_limit ? formatTimeLimitDisplay(record?.time_limit) : 'Disabled',
        sub: record?.allow_time_limit ? 'SLA deadline per layer' : 'No automatic timeout',
        icon: 'solar:clock-circle-broken',
        variant: record?.allow_time_limit ? 'warning' : 'secondary',
      },
      {
        label: 'Routing & Override Rules',
        value: `${enabledRules} / ${RULE_FLAGS.length}`,
        sub: 'Active workflow options',
        icon: 'solar:tuning-2-broken',
        variant: enabledRules > 0 ? 'info' : 'secondary',
      },
    ];
  },

  sections: (record) => [
    {
      key: 'overview',
      title: 'Engine Configuration',
      icon: 'solar:shield-keyhole-broken',
      guideAnchorId: 'erp-signatory-engine/detail.overview',
      xl: 12,
      fields: [
        { label: 'Engine Name', key: 'name', xl: 4, lg: 4 },
        {
          label: 'Task Type',
          key: 'task_type',
          type: 'badge',
          badgeBg: 'primary',
          xl: 4,
          lg: 4,
        },
        { label: 'Company', key: 'company_name', xl: 4, lg: 4 },
        {
          label: 'Location Scope',
          value: record?.location_name || 'All Locations',
          xl: 4,
          lg: 4,
        },
        {
          label: 'Approval Time Limit',
          value: record?.allow_time_limit
            ? formatTimeLimitDisplay(record?.time_limit)
            : 'No Time Limit',
          xl: 4,
          lg: 4,
        },
        {
          label: 'Created At',
          key: 'created_at',
          type: 'date',
          xl: 4,
          lg: 4,
        },
        {
          label: 'Description',
          key: 'description',
          type: 'textBlock',
          col: 12,
          placeholder: 'No description provided.',
        },
      ],
    },
    {
      key: 'rules',
      title: 'Routing, Override & Signatory Rules',
      icon: 'solar:tuning-2-broken',
      guideAnchorId: 'erp-signatory-engine/detail.rules',
      xl: 12,
      fields: [
        ...RULE_FLAGS.map((rule) => ({
          label: rule.label,
          value: Boolean(record?.[rule.key]),
          xl: 4,
          lg: 4,
          render: (val) => (
            <div className="d-flex flex-column gap-1">
              <div>{renderRuleBadge(val)}</div>
              <span className="text-muted fs-11">{rule.description}</span>
            </div>
          ),
        })),
        {
          label: 'Enforce Approval Time Limit',
          value: Boolean(record?.allow_time_limit),
          xl: 4,
          lg: 4,
          render: (val) => (
            <div className="d-flex flex-column gap-1">
              <div>{renderRuleBadge(val)}</div>
              <span className="text-muted fs-11">
                {val
                  ? `Deadline: ${formatTimeLimitDisplay(record?.time_limit)}`
                  : 'Signatories have unlimited time to respond.'}
              </span>
            </div>
          ),
        },
      ],
    },
  ],
};

export default SIGNATORY_ENGINE_DETAIL_CONFIG;
