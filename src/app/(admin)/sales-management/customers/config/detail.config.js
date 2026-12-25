import { DETAILS_ACTIONS } from '@/core';
import { balanceText, money } from '../utils/helper';

export const CUSTOMER_DETAIL_ACTIONS = [
  DETAILS_ACTIONS.EDIT,
  DETAILS_ACTIONS.HISTORY,
];

export const buildCustomerStats = (overview) => (record) => {
  if (!record) return [];
  const credit = overview?.credit;
  const exposure = Number(credit?.total || 0);
  const limit = Number(credit?.credit_limit ?? record.credit_limit ?? 0);
  const ledger = credit?.parts?.find((p) => p.key === 'ledger')?.amount;

  return [
    {
      label: 'Credit Limit',
      value: money(limit),
      icon: 'solar:card-2-broken',
      variant: 'primary',
    },
    {
      label: 'Receivable Balance',
      value: balanceText(ledger),
      sub: 'Posted and pending vouchers',
      icon: 'solar:wallet-money-broken',
      variant: 'info',
    },
    {
      label: 'Total Exposure',
      value: money(exposure),
      sub: `${(credit?.parts || []).length} source(s)`,
      icon: 'solar:chart-2-broken',
      variant: exposure > limit ? 'danger' : 'warning',
    },
    record.credit_hold
      ? {
          label: 'Available Credit',
          value: 'On hold',
          sub: 'Orders and deliveries are blocked',
          icon: 'solar:lock-keyhole-broken',
          variant: 'danger',
        }
      : {
          label: 'Available Credit',
          value: money(credit?.available),
          icon: 'solar:shield-check-broken',
          variant: Number(credit?.available) < 0 ? 'danger' : 'success',
        },
  ];
};

export const buildCustomerSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Profile',
      icon: 'solar:user-id-broken',
      guideAnchor: 'customers/detail.overview',
      columns: 2,
      fields: [
        { label: 'Code', key: 'customer_code', fontMonospace: true },
        { label: 'Trade Name', key: 'trade_name' },
        { label: 'Phone', key: 'contact_no' },
        { label: 'Email', key: 'email' },
        { label: 'Website', key: 'website' },
        { label: 'Sister Company', key: 'intercompany_company_name' },
        {
          label: 'Notes',
          key: 'notes',
          xl: 12,
          lg: 12,
          sm: 12,
          placeholder: '—',
        },
      ],
    },
    {
      title: 'Commercial, Credit & Tax',
      icon: 'solar:card-2-broken',
      guideAnchor: 'customers/detail.commercial',
      columns: 2,
      fields: [
        { label: 'Payment Term', key: 'payment_term_name' },
        {
          label: 'Currency',
          key: 'currency_code',
          render: (v) => v || 'Base currency',
        },
        { label: 'Salesperson', key: 'salesperson_name' },
        {
          label: 'Receivable Account',
          key: 'ar_account_name',
          render: (v) => v || 'Group / configured',
        },
        { label: 'BIN', key: 'bin_no', fontMonospace: true },
        { label: 'TIN', key: 'tin_no', fontMonospace: true },
        { label: 'Default VAT', key: 'default_tax_code_name' },
        {
          label: 'Withholds',
          key: 'vds_applicable',
          render: (_, rec) =>
            [rec.vds_applicable && 'VDS', rec.ait_applicable && 'AIT']
              .filter(Boolean)
              .join(', ') || 'Nothing',
        },
        ...(record.credit_hold
          ? [
              {
                label: 'Hold Reason',
                key: 'credit_hold_reason',
                xl: 12,
                lg: 12,
                sm: 12,
              },
            ]
          : []),
      ],
    },
  ];
};

export const CUSTOMERS_DETAIL_CONFIG = {
  guideId: 'customers/detail',
  statsGuideAnchor: 'customers/detail.stats',
  actions: CUSTOMER_DETAIL_ACTIONS,
  sections: buildCustomerSections,
};

export default CUSTOMERS_DETAIL_CONFIG;
