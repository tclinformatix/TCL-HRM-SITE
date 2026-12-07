import { DETAILS_ACTIONS } from '@/core';
import { labelOf } from '@/components/sales/salesHelpers';

export const LOST_REASONS = [
  { value: 'PRICE', label: 'Price too high' },
  { value: 'COMPETITOR', label: 'Went to a competitor' },
  { value: 'DELIVERY', label: 'Delivery time' },
  { value: 'SPECIFICATION', label: 'Specification / quality' },
  { value: 'NO_DECISION', label: 'No decision / project dropped' },
  { value: 'EXPIRED', label: 'Expired without reply' },
  { value: 'OTHER', label: 'Other' },
];

export const QUOTATION_CONFIRM = {
  submit: {
    label: 'Submit for Approval',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    message:
      'Send this quotation to its approvers? It cannot be edited while they review it.',
  },
  revise: {
    label: 'Revise',
    variant: 'primary',
    icon: 'solar:copy-broken',
    message:
      'Create the next revision as a draft? This revision is marked Revised.',
  },
  cancel: {
    label: 'Cancel Quotation',
    variant: 'danger',
    icon: 'solar:close-circle-broken',
    message: 'Cancel this quotation?',
  },
  delete: {
    label: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    message: 'Delete this draft quotation?',
  },
};

export const buildQuotationSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Quotation',
      icon: 'solar:document-text-broken',
      guideAnchor: 'quotations/detail.overview',
      columns: 2,
      fields: [
        {
          label: 'Customer',
          key: 'customer_name',
          render: (_, rec) =>
            `${rec.customer_name || ''} (${rec.customer_code || ''})`,
        },
        { label: 'Reference', key: 'customer_reference' },
        { label: 'Date', key: 'document_date' },
        { label: 'Valid Until', key: 'valid_until' },
        { label: 'Payment Term', key: 'payment_term_name' },
        {
          label: 'Price List',
          key: 'price_list_name',
          render: (v) => v || 'Automatic',
        },
        { label: 'Salesperson', key: 'salesperson_name' },
        { label: 'Ship To', key: 'ship_to_label' },
        { label: 'Project', key: 'project_name' },
        { label: 'Approved By', key: 'approved_by_name' },
        ...(record.lost_reason
          ? [
              {
                label: 'Lost',
                key: 'lost_reason',
                xl: 12,
                lg: 12,
                sm: 12,
                render: () =>
                  `${labelOf(LOST_REASONS, record.lost_reason)}${record.lost_remarks ? ` — ${record.lost_remarks}` : ''}`,
              },
            ]
          : []),
        ...(record.rejection_reason
          ? [
              {
                label: 'Rejection Reason',
                key: 'rejection_reason',
                xl: 12,
                lg: 12,
                sm: 12,
              },
            ]
          : []),
        ...(record.terms
          ? [{ label: 'Terms', key: 'terms', xl: 12, lg: 12, sm: 12 }]
          : []),
      ],
    },
  ];
};

export const QUOTATIONS_DETAIL_CONFIG = {
  guideId: 'quotations/detail',
  actions: [DETAILS_ACTIONS.HISTORY],
  sections: buildQuotationSections,
};

export default QUOTATIONS_DETAIL_CONFIG;
