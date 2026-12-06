import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import {
  renderCsActor,
  renderCsCodeLink,
  renderCsPoCountButton,
  renderCsRecommendationNotes,
  renderCsRejectionReason,
} from '../components/detailRenderers';

export const getRelationId = (value) => {
  if (!value) return '';
  return typeof value === 'object' ? value.id || value.value || '' : value;
};

export const formatCsDateTime = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
};

export const getCsPoList = (record) => {
  if (!record) return [];
  const po = record.po;
  const purchaseOrderNo = record.purchase_order_no || record.po_no;
  if (Array.isArray(po)) return po;
  const relId = getRelationId(po);
  return relId ? [{ po: relId, po_no: purchaseOrderNo }] : [];
};

export const COMPARATIVE_STATEMENT_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'submit',
    recordKey: 'can_submit',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    label: 'Submit',
    statusFallback: (s) => String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Submit Comparative Statement',
      message:
        'Are you sure you want to submit this Comparative Statement for approval? At least one line item must be awarded.',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: 're_draft',
    permission: PERMISSIONS.CREATE,
    apiMethod: 'reDraft',
    recordKey: 'can_re_draft',
    placement: 'primary',
    variant: 'warning',
    icon: 'solar:refresh-circle-broken',
    label: 'Re-Draft',
    statusFallback: (s) => String(s).toUpperCase() === 'REJECTED',
    confirm: {
      title: 'Re-Draft Comparative Statement',
      message:
        'Return this rejected Comparative Statement to DRAFT so line awards can be updated before re-submission?',
      confirmLabel: 'Re-Draft',
      variant: 'warning',
      icon: 'solar:refresh-circle-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    apiMethod: 'cancel',
    recordKey: 'can_cancel',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:close-circle-broken',
    label: 'Cancel',
    requiresReason: false,
    statusFallback: (s) =>
      ['DRAFT', 'PENDING_APPROVAL'].includes(String(s).toUpperCase()),
    confirm: {
      title: 'Cancel Comparative Statement',
      message:
        'Are you sure you want to cancel this Comparative Statement? This action cannot be undone.',
      confirmLabel: 'Cancel Statement',
      variant: 'danger',
      icon: 'solar:close-circle-broken',
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:file-download-broken',
    label: 'Export PDF',
    statusFallback: () => true,
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildCsSections =
  ({ onOpenPoModal } = {}) =>
  (record) => {
    const rfqId = getRelationId(record?.rfq);
    const requisitionId = getRelationId(record?.requisition);
    const poList = getCsPoList(record);

    const fields = [
      {
        label: 'RFQ Number',
        key: 'rfq_no',
        render: () =>
          renderCsCodeLink({
            href: rfqId
              ? `/procurement-management/request-for-quotation/${rfqId}`
              : '',
            title: 'Click to view RFQ Details',
            children: record?.rfq_no || '—',
          }),
      },
      {
        label: 'Requisition Number',
        key: 'requisition_no',
        render: () =>
          renderCsCodeLink({
            href: requisitionId
              ? `/requisition-management/requisition-details/${requisitionId}`
              : '',
            title: 'Click to view Requisition Details',
            children: record?.requisition_no || '—',
          }),
      },
      {
        label: 'Number of POs',
        key: 'po',
        render: () => renderCsPoCountButton(poList.length, onOpenPoModal),
      },
      {
        label: 'Created By',
        key: 'created_by_name',
        render: () =>
          renderCsActor(record?.created_by_name, record?.created_by),
      },
      {
        label: 'Created At',
        key: 'created_at',
        fontMonospace: true,
        render: (val) => (val ? formatCsDateTime(val) : '—'),
      },
      {
        label: 'Last Updated At',
        key: 'last_updated_at',
        fontMonospace: true,
        render: (val) => (val ? formatCsDateTime(val) : '—'),
      },
      {
        label: 'Recommendation Notes',
        key: 'recommendation_notes',
        col: 12,
        render: renderCsRecommendationNotes,
      },
    ];

    if (record?.rejection_reason) {
      fields.push({
        label: 'Rejection Reason',
        key: 'rejection_reason',
        col: 12,
        render: renderCsRejectionReason,
      });
    }

    return [
      {
        title: 'CS Overview',
        icon: 'solar:document-text-broken',
        guideAnchor: 'comparative-statement/detail.overview',
        columns: 3,
        fields,
      },
    ];
  };

export const COMPARATIVE_STATEMENT_DETAIL_CONFIG = {
  guideId: 'comparative-statement/detail',
  actions: COMPARATIVE_STATEMENT_DETAIL_ACTIONS,
  sections: buildCsSections(),
};

export default COMPARATIVE_STATEMENT_DETAIL_CONFIG;
