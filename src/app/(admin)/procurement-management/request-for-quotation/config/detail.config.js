import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import {
  renderActorWithCode,
  renderRfqCodeLink,
  renderRfqSelectedSuppliers,
} from '../components/detailRenderers';

export const RFQ_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.PUBLISH,
    permission: PERMISSIONS.PUBLISH,
    apiMethod: 'publish',
    recordKey: 'can_publish',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:plain-2-broken',
    label: 'Publish',
    statusFallback: (s) => String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Publish RFQ',
      message:
        'Are you sure you want to publish this RFQ to the selected suppliers?',
      confirmLabel: 'Publish',
      variant: 'success',
      icon: 'solar:plain-2-broken',
      irreversible: false,
    },
  },
  DETAILS_ACTIONS.EDIT,
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    apiMethod: 'cancel',
    recordKey: 'can_cancel',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:close-circle-broken',
    label: 'Cancel',
    statusFallback: (s) =>
      ['DRAFT', 'PUBLISHED'].includes(String(s).toUpperCase()),
    confirm: {
      title: 'Cancel RFQ',
      message:
        'Are you sure you want to cancel this RFQ? This action cannot be undone.',
      confirmLabel: 'Cancel RFQ',
      variant: 'danger',
      icon: 'solar:close-circle-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildRfqSections =
  ({ activeCompanyId, onOpenSupplierQuotation } = {}) =>
  (record) => {
    const sourceDocumentCode =
      record?.raised_requisition_for_po_code ||
      (record?.po_id ? record?.po_no : record?.requisition_no);
    const sourceDocumentHref = record?.raised_requisition_for_po_pk
      ? `/procurement-management/raised-requisitions-for-purchase/${record.raised_requisition_for_po_pk}`
      : '';
    const requisitionHref = record?.requisition_pk
      ? `/requisition-management/requisition-details/${record.requisition_pk}`
      : '';

    const fields = [
      { label: 'RFQ Number', key: 'rfq_no', mono: true },
      {
        label: 'Source Type',
        key: 'po_id',
        render: (val) => (val ? 'Purchase Order' : 'Requisition'),
      },
      {
        label: 'Source Document',
        key: 'raised_requisition_for_po_code',
        render: () =>
          renderRfqCodeLink({
            href: sourceDocumentHref,
            title: 'Click to view Raised Requisition Details',
            children: sourceDocumentCode || '—',
          }),
      },
      {
        label: 'Requisition No',
        key: 'requisition_no',
        render: () =>
          renderRfqCodeLink({
            href: requisitionHref,
            title: 'Click to view Requisition Details',
            children: record?.requisition_no || '—',
          }),
      },
      {
        label: 'Deadline',
        key: 'deadline',
        mono: true,
        render: (val) =>
          val ? new Date(val).toLocaleDateString('en-GB') : '—',
      },
    ];

    if (record?.po_id) {
      fields.push(
        {
          label: 'Item Required Delivery Date',
          key: 'item_required_delivery_date',
          mono: true,
          render: (val) =>
            val ? new Date(val).toLocaleDateString('en-GB') : '—',
        },
        {
          label: 'Terms & Conditions ID',
          key: 'terms_and_conditions_id',
          mono: true,
        }
      );
    }

    fields.push(
      { label: 'Delivery Location', key: 'delivery_location' },
      {
        label: 'Created By',
        key: 'created_by_name',
        render: () =>
          renderActorWithCode(record?.created_by_name, record?.created_by),
      },
      {
        label: 'Created At',
        key: 'created_at',
        mono: true,
        render: (val) => (val ? new Date(val).toLocaleString('en-GB') : '—'),
      }
    );

    if (record?.last_updated_by) {
      fields.push(
        {
          label: 'Last Updated By',
          key: 'last_updated_by_name',
          render: () =>
            renderActorWithCode(
              record?.last_updated_by_name,
              record?.last_updated_by
            ),
        },
        {
          label: 'Last Updated At',
          key: 'last_updated_at',
          mono: true,
          render: (val) =>
            val ? new Date(val).toLocaleString('en-GB') : '—',
        }
      );
    }

    fields.push(
      { label: 'Notes', key: 'notes', colSpan: 12 },
      {
        label: 'Selected Suppliers',
        key: 'selected_suppliers_info',
        colSpan: 12,
        render: (list) =>
          renderRfqSelectedSuppliers(list, {
            activeCompanyId,
            onOpenSupplierQuotation,
          }),
      }
    );

    return [
      {
        title: 'RFQ Overview',
        icon: 'solar:letter-opened-broken',
        guideAnchor: 'request-for-quotation/detail.overview',
        columns: 3,
        fields,
      },
    ];
  };

export const RFQ_DETAIL_CONFIG = {
  guideId: 'request-for-quotation/detail',
  actions: RFQ_DETAIL_ACTIONS,
};

export default RFQ_DETAIL_CONFIG;
