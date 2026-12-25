import { formatAmount } from '@/core';

export const CASH_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'md',
  title: (record) =>
    record?.bank_name || record?.account_name || 'Cash Position Details',
  subtitle: (record) =>
    record?.account_number ? `Account #${record.account_number}` : 'Bank Cash Position',
  sections: [
    {
      title: 'Cash Position Breakdown',
      icon: 'solar:wallet-money-broken',
      fields: [
        {
          label: 'Bank Account',
          key: 'bank_name',
          value: (r) => r?.bank_name || r?.account_name || '—',
          md: 6,
        },
        { label: 'Account Number', key: 'account_number', type: 'code', md: 6 },
        {
          label: 'GL Balance',
          key: 'gl_balance',
          type: 'code',
          value: (r) => formatAmount(r?.gl_balance),
          md: 6,
        },
        {
          label: 'Restricted',
          key: 'restricted',
          type: 'code',
          value: (r) => formatAmount(r?.restricted),
          md: 6,
        },
        {
          label: 'Outstanding Cheques',
          key: 'outstanding_cheques',
          type: 'code',
          value: (r) => formatAmount(r?.outstanding_cheques),
          md: 6,
        },
        {
          label: 'Available',
          key: 'available',
          type: 'code',
          value: (r) => formatAmount(r?.available),
          md: 6,
        },
      ],
    },
  ],
};

export default CASH_DETAIL_CONFIG;
