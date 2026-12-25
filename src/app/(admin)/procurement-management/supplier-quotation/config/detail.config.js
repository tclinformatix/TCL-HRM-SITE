import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import {
  renderSqCodeLink,
  renderTextWithMonoCode,
} from '../components/detailRenderers';

export const SUPPLIER_QUOTATION_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'submit',
    recordKey: 'can_submit',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    label: 'Submit',
    statusFallback: (s) =>
      ['PENDING', 'VIEWED'].includes(String(s).toUpperCase()),
    confirm: {
      title: 'Submit Quotation',
      message: 'Are you sure you want to submit this supplier quotation?',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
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
    statusFallback: (s) => String(s).toUpperCase() !== 'CANCELLED',
    confirm: {
      title: 'Cancel Quotation',
      message:
        'Are you sure you want to cancel this supplier quotation? This action cannot be undone.',
      confirmLabel: 'Cancel Quotation',
      variant: 'danger',
      icon: 'solar:close-circle-broken',
      irreversible: true,
    },
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildSupplierQuotationSections = (record) => {
  const rfqId =
    typeof record?.rfq === 'object'
      ? record?.rfq?.id || record?.rfq?.value
      : record?.rfq;

  const fields = [
    { label: 'Quotation Number', key: 'quotation_no', mono: true },
    {
      label: 'RFQ Number',
      key: 'rfq_no',
      render: () =>
        renderSqCodeLink({
          href: rfqId
            ? `/procurement-management/request-for-quotation/${rfqId}`
            : '',
          title: 'Click to view RFQ Details',
          children: record?.rfq_no || '—',
        }),
    },
    {
      label: 'Supplier',
      key: 'supplier_name',
      render: () =>
        renderTextWithMonoCode(record?.supplier_name, record?.supplier_code),
    },
  ];

  if (record?.quotation_currency_code) {
    fields.push({
      label: 'Currency',
      key: 'quotation_currency_code',
      render: () =>
        renderTextWithMonoCode(
          record.quotation_currency_code,
          record.exchange_rate,
          'Rate: '
        ),
    });
  }

  if (record?.quotation_date) {
    fields.push({
      label: 'Quotation Date',
      key: 'quotation_date',
      mono: true,
      render: (val) => new Date(val).toLocaleDateString('en-GB'),
    });
  }

  if (record?.validity_date) {
    fields.push({
      label: 'Validity Date',
      key: 'validity_date',
      mono: true,
      render: (val) => new Date(val).toLocaleDateString('en-GB'),
    });
  }

  if (record?.proposed_delivery_date) {
    fields.push({
      label: 'Proposed Delivery Date',
      key: 'proposed_delivery_date',
      mono: true,
      render: (val) => new Date(val).toLocaleDateString('en-GB'),
    });
  }

  if (record?.delivery_terms) {
    fields.push({ label: 'Delivery Terms', key: 'delivery_terms' });
  }
  if (record?.payment_terms) {
    fields.push({ label: 'Payment Terms', key: 'payment_terms' });
  }

  fields.push(
    {
      label: 'Created By',
      key: 'created_by_name',
      render: () =>
        renderTextWithMonoCode(
          record?.created_by_name,
          record?.created_by || '—'
        ),
    },
    {
      label: 'Created At',
      key: 'created_at',
      mono: true,
      render: (val) => (val ? new Date(val).toLocaleString('en-GB') : '—'),
    }
  );

  if (record?.submitted_by) {
    fields.push(
      {
        label: 'Submitted By',
        key: 'submitted_by_name',
        render: () =>
          renderTextWithMonoCode(
            record?.submitted_by_name,
            record?.submitted_by || '—'
          ),
      },
      {
        label: 'Submitted At',
        key: 'submitted_at',
        mono: true,
        render: (val) => (val ? new Date(val).toLocaleString('en-GB') : '—'),
      }
    );
  }

  fields.push(
    {
      label: 'VAT %',
      key: 'value_added_tax_percentage',
      mono: true,
      render: (val) => `${Number(val || 0).toFixed(2)}%`,
    },
    {
      label: 'AIT %',
      key: 'advance_income_tax_percentage',
      mono: true,
      render: (val) => `${Number(val || 0).toFixed(2)}%`,
    },
    {
      label: 'Discount Amount',
      key: 'discount_amount',
      mono: true,
      render: (val) =>
        Number(val || 0).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
    }
  );

  if (record?.notes) {
    fields.push({ label: 'Notes', key: 'notes', colSpan: 12 });
  }

  return [
    {
      title: 'Overview',
      icon: 'solar:document-text-broken',
      guideAnchor: 'supplier-quotation/detail.overview',
      columns: 3,
      fields,
    },
  ];
};

export const SUPPLIER_QUOTATION_DETAIL_CONFIG = {
  guideId: 'supplier-quotation/detail',
  actions: SUPPLIER_QUOTATION_DETAIL_ACTIONS,
  sections: buildSupplierQuotationSections,
};

export default SUPPLIER_QUOTATION_DETAIL_CONFIG;
