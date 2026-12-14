import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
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

const hasNoOrders = (doc) =>
  (doc?.lines || []).every((l) => Number(l.ordered_quantity) === 0);

export const QUOTATION_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    label: 'PDF',
    icon: 'solar:printer-minimalistic-broken',
    placement: 'primary',
    variant: 'soft-secondary',
    visible: (doc) => Boolean(doc?.id),
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    label: 'Edit',
    icon: 'solar:pen-2-broken',
    placement: 'primary',
    variant: 'soft-warning',
    visible: (doc) => Boolean(doc?.is_editable),
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    label: QUOTATION_CONFIRM.submit.label,
    icon: QUOTATION_CONFIRM.submit.icon,
    placement: 'primary',
    variant: 'soft-success',
    visible: (doc) => Boolean(doc?.is_editable),
    confirm: {
      title: QUOTATION_CONFIRM.submit.label,
      message: QUOTATION_CONFIRM.submit.message,
      confirmLabel: QUOTATION_CONFIRM.submit.label,
      variant: 'success',
      icon: QUOTATION_CONFIRM.submit.icon,
      irreversible: false,
    },
  },
  {
    key: 'mark_lost',
    permission: PERMISSIONS.MARK_LOST,
    label: 'Mark Lost',
    icon: 'solar:sad-circle-broken',
    placement: 'dropdown',
    variant: 'danger',
    modalTitle: 'Mark Quotation Lost',
    modalMessage: 'Record why this quotation was lost.',
    submitLabel: 'Mark Lost',
    irreversible: true,
    visible: (doc) =>
      ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(
        doc?.status
      ) && hasNoOrders(doc),
    promptFields: [
      {
        name: 'reason',
        type: 'select',
        label: 'Why was it lost?',
        options: LOST_REASONS,
        required: true,
        isClearable: false,
        col: 12,
      },
      {
        name: 'remarks',
        type: 'textarea',
        label: 'Remarks',
        rows: 3,
        required: false,
        col: 12,
      },
    ],
  },
  {
    key: DETAILS_ACTIONS.REVISE,
    permission: PERMISSIONS.REVISE,
    label: QUOTATION_CONFIRM.revise.label,
    icon: QUOTATION_CONFIRM.revise.icon,
    placement: 'dropdown',
    variant: 'primary',
    requiresReason: false,
    visible: (doc) =>
      ['APPROVED', 'REJECTED', 'LOST'].includes(doc?.status) &&
      hasNoOrders(doc),
    confirm: {
      title: 'Revise Quotation',
      message: QUOTATION_CONFIRM.revise.message,
      confirmLabel: QUOTATION_CONFIRM.revise.label,
      variant: 'primary',
      icon: QUOTATION_CONFIRM.revise.icon,
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    label: QUOTATION_CONFIRM.cancel.label,
    icon: QUOTATION_CONFIRM.cancel.icon,
    placement: 'dropdown',
    variant: 'danger',
    requiresReason: false,
    visible: (doc) => ['DRAFT', 'REJECTED', 'APPROVED'].includes(doc?.status),
    confirm: {
      title: QUOTATION_CONFIRM.cancel.label,
      message: QUOTATION_CONFIRM.cancel.message,
      confirmLabel: QUOTATION_CONFIRM.cancel.label,
      variant: 'danger',
      icon: QUOTATION_CONFIRM.cancel.icon,
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    label: QUOTATION_CONFIRM.delete.label,
    icon: QUOTATION_CONFIRM.delete.icon,
    placement: 'dropdown',
    variant: 'danger',
    visible: (doc) => doc?.status === 'DRAFT',
    confirm: {
      title: 'Delete Quotation',
      message: QUOTATION_CONFIRM.delete.message,
      confirmLabel: QUOTATION_CONFIRM.delete.label,
      variant: 'danger',
      icon: QUOTATION_CONFIRM.delete.icon,
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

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
  actions: QUOTATION_DETAIL_ACTIONS,
  sections: buildQuotationSections,
};

export default QUOTATIONS_DETAIL_CONFIG;
