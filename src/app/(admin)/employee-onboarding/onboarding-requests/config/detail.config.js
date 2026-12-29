import { formatDateText } from '@/core';
import { ONBOARDING_REQUESTS_CONFIG } from './module.config';

const third = { xl: 4, lg: 4, md: 6 };

export const buildRequestSummarySections = (record) => [
  {
    title: 'Request',
    titleIcon: 'solar:clipboard-check-broken',
    guideAnchor: 'onboarding-requests/detail.request',
    fields: [
      { label: 'Employee Name', value: record.employee_name, ...third },
      { label: 'Employee ID', value: record.employee_code, type: 'code', ...third },
      {
        label: 'Request Type',
        value: record.request_type === 'New' ? 'New employee' : 'Update of an existing employee',
        ...third,
      },
      { label: 'Company', value: record.company_name, ...third },
      { label: 'Working Location', value: record.working_location_name, ...third },
      {
        label: 'Source',
        value: record.bulk_file_name
          ? `${record.source_display} (${record.bulk_file_name})`
          : record.source_display,
        ...third,
      },
      { label: 'Submitted By', value: record.submitted_by_name, ...third },
      { label: 'Submitted On', value: formatDateText(record.submitted_at), ...third },
      ...(record.resubmitted_at
        ? [{ label: 'Resubmitted On', value: formatDateText(record.resubmitted_at), ...third }]
        : []),
      ...(record.decided_at
        ? [
            { label: `${record.status} By`, value: record.decided_by_name, ...third },
            { label: `${record.status} On`, value: formatDateText(record.decided_at), ...third },
          ]
        : []),
      ...(record.decision_comment
        ? [
            {
              label: 'Comment',
              value: record.decision_comment,
              type: 'textBlock',
              xl: 12,
              lg: 12,
              md: 12,
              sm: 12,
            },
          ]
        : []),
    ],
  },
];

export const ONBOARDING_REQUEST_DETAIL_CONFIG = {
  guideId: 'onboarding-requests/detail',
  actions: ONBOARDING_REQUESTS_CONFIG.detailsActions,
  fallbackUrl: ONBOARDING_REQUESTS_CONFIG.basePath,
  title: (record) => record?.employee_name || 'Onboarding Request',
  subtitle: (record) =>
    record ? `Request #${record.id} | Employee ID: ${record.employee_code}` : '',
  status: (record) => record?.status,
  sections: buildRequestSummarySections,
};

export default ONBOARDING_REQUEST_DETAIL_CONFIG;
