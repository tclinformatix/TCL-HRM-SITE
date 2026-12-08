import { fmt } from '../utils/helper';

export const RECEIPT_DETAIL_CONFIG = {
  title: (record) => record?.receipt_no || `Receipt #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.payer_display || record?.payer_name
      ? `Payer: ${record.payer_display || record.payer_name}`
      : 'Receipt Details',
  status: (record) => record?.status,
  status_display: (record) => record?.status_display || record?.status,
  fallbackUrl: '/accounting/receipt-management',
  guideId: 'receipt-management/detail',
  sections: (record) => [
    {
      title: 'Receipt Details',
      icon: 'solar:wallet-money-broken',
      fields: [
        {
          label: 'Type',
          value: record?.receipt_type_display || record?.receipt_type || '—',
        },
        {
          label: 'Method',
          value: record?.receipt_method_display || record?.receipt_method || '—',
        },
        {
          label: 'Payer',
          value: record?.payer_display || record?.payer_name || '—',
        },
        {
          label: 'Date',
          value: record?.receipt_date || '—',
          fontMonospace: true,
        },
        {
          label: 'Amount',
          value: fmt(record?.amount),
          fontMonospace: true,
        },
        {
          label: 'Allocated',
          value: fmt(record?.allocated_total),
          fontMonospace: true,
        },
        {
          label: 'Unapplied',
          value: fmt(record?.unapplied_amount),
          fontMonospace: true,
        },
        {
          label: 'Bank Account',
          value:
            [record?.bank_account_number, record?.bank_account_name]
              .filter(Boolean)
              .join(' · ') || '—',
        },
        {
          label: 'Cost Center',
          value: record?.cost_center_name || '—',
        },
        {
          label: 'FX Rate',
          value: record?.fx_rate || '1.0',
          fontMonospace: true,
        },
        ...(record?.rejection_reason
          ? [{ label: 'Rejection Reason', value: record.rejection_reason }]
          : []),
        {
          label: 'Narration',
          value: record?.narration || '—',
          colProps: { xl: 12, lg: 12, sm: 12 },
        },
      ],
    },
  ],
};

export default RECEIPT_DETAIL_CONFIG;
