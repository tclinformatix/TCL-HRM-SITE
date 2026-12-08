import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import EntityLink from '@/components/planning/EntityLink';
import formatDate from '@/utils/formatDate';

export const DPR_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Submit',
    icon: 'solar:check-circle-broken',
    placement: 'primary',
    variant: 'soft-primary',
    visible: (doc) => doc?.status === 'draft',
    confirm: {
      title: 'Submit Daily Progress Report',
      message:
        'Submit this Daily Progress Report? Logging weather-lost hours auto-creates a Forecast weather DelayEvent on submit.',
      confirmLabel: 'Submit',
      variant: 'primary',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.APPROVE,
    permission: PERMISSIONS.APPROVE,
    label: 'Approve',
    icon: 'solar:verified-check-broken',
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => Boolean(doc?.can_approve),
    confirm: {
      title: 'Approve Daily Progress Report',
      message: 'Are you sure you want to approve this Daily Progress Report?',
      confirmLabel: 'Approve',
      variant: 'success',
      icon: 'solar:verified-check-broken',
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) => Boolean(doc?.can_edit),
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: 'Delete',
    icon: 'solar:trash-bin-trash-broken',
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => Boolean(doc?.can_delete),
    confirm: {
      title: 'Delete Daily Progress Report',
      message: 'Permanently delete this draft Daily Progress Report?',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildDprSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Daily Progress Report Specifications',
      icon: 'solar:buildings-2-broken',
      columns: 4,
      fields: [
        {
          label: 'Report Date',
          key: 'report_date',
          render: (v) => (v ? formatDate(v) : '—'),
        },
        { label: 'Project Code', key: 'project_code', monospace: true },
        { label: 'Location Reference', key: 'location_ref' },
        {
          label: 'Weather',
          key: 'weather',
          render: (v, rec) => rec.weather_display || v || '—',
        },
        {
          label: 'Lost Hours',
          key: 'weather_lost_hours',
          monospace: true,
          render: (v) => (v != null ? Number(v).toFixed(3) : '—'),
        },
        {
          label: 'Delay Event',
          key: 'delay_event_ref',
          render: (v, rec) =>
            v ? (
              <EntityLink
                type="delay"
                id={v}
                projectCode={rec.project_code}
                label="Weather Delay Event"
              />
            ) : (
              '—'
            ),
        },
        { label: 'Prepared By', key: 'prepared_by' },
        {
          label: 'Summary',
          key: 'summary',
          xl: 12,
          lg: 12,
          sm: 12,
        },
        {
          label: 'Issues / Delays',
          key: 'issues',
          xl: 12,
          lg: 12,
          sm: 12,
        },
      ],
    },
  ];
};

export const DPR_DETAIL_CONFIG = {
  actions: DPR_DETAIL_ACTIONS,
  sections: buildDprSections,
};

export default DPR_DETAIL_CONFIG;
