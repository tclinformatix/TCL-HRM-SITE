import { Badge } from 'react-bootstrap';
import { fmt } from '../utils/helper';

export const PAYMENT_DETAIL_CONFIG = {
  title: (record) => record?.payment_no || `Payment #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.payee_name || record?.supplier_name
      ? `Payee: ${record.payee_name || record.supplier_name}`
      : 'Payment Details',
  status: (record) => record?.status,
  status_display: (record) => record?.status_display || record?.status,
  fallbackUrl: '/accounting/payment-management',
  guideId: 'payment-management/detail',
  sections: (record) => [
    {
      title: 'Payment Details',
      icon: 'solar:wallet-money-broken',
      fields: [
        {
          label: 'Type',
          value: record?.payment_type_display || record?.payment_type || '—',
        },
        {
          label: 'Method',
          value: record?.payment_method || '—',
        },
        {
          label: 'Payee',
          value: record?.payee_name || record?.supplier_name || '—',
        },
        {
          label: 'Date',
          value: record?.payment_date || '—',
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
          label: 'Withheld AIT',
          value: fmt(record?.withheld_ait),
          fontMonospace: true,
        },
        {
          label:
            record?.payment_method === 'CHEQUE'
              ? 'Net Paid (Cheque Amount)'
              : 'Net Paid from Bank',
          value: fmt(record?.net_amount),
          fontMonospace: true,
        },
        ...(record?.rejection_reason
          ? [{ label: 'Rejection Reason', value: record.rejection_reason }]
          : []),
        ...(parseFloat(record?.advance_amount) > 0
          ? [
              {
                label: 'Advance (Before Billing)',
                value: fmt(record.advance_amount),
                fontMonospace: true,
              },
            ]
          : []),
        ...(record?.payment_type === 'VENDOR'
          ? [
              {
                label: 'Bills Chosen',
                render: () =>
                  record.allocation_strategy === 'FIFO' ? (
                    <Badge bg="info">Oldest first</Badge>
                  ) : (
                    <Badge bg="light" text="dark">
                      By hand
                    </Badge>
                  ),
              },
            ]
          : []),
        ...(record?.narration
          ? [
              {
                label: 'Narration',
                value: record.narration,
                colProps: { xl: 12, lg: 12, sm: 12 },
              },
            ]
          : []),
      ],
    },
  ],
};

export default PAYMENT_DETAIL_CONFIG;
