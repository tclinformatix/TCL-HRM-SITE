'use client';

import CompanyConfigPage from '@/components/config/CompanyConfigPage';
import { SALES_CONFIGURATION_CONFIG } from './config/module.config';
import { salesConfigApi } from './utils/salesConfigApi';

const SECTIONS = [
  {
    title: 'Receivables & Advances',
    icon: 'solar:hand-money-broken',
    description:
      'Blank receivable / advance accounts fall back to the treasury configuration used by receipts.',
    fields: [
      { key: 'ar_account', label: 'Accounts Receivable', kind: 'account' },
      {
        key: 'customer_advance_account',
        label: 'Customer Advances',
        kind: 'account',
      },
      {
        key: 'bad_debt_account',
        label: 'Bad Debt / Write-off',
        kind: 'account',
      },
    ],
  },
  {
    title: 'Revenue & Cost of Sales',
    icon: 'solar:graph-up-broken',
    description:
      "An item category's own revenue / return / COGS account wins over these defaults.",
    fields: [
      {
        key: 'default_revenue_account',
        label: 'Default Sales Revenue',
        kind: 'account',
        required: true,
      },
      {
        key: 'service_revenue_account',
        label: 'Service Revenue',
        kind: 'account',
      },
      {
        key: 'sales_return_account',
        label: 'Sales Returns',
        kind: 'account',
      },
      {
        key: 'sales_discount_account',
        label: 'Discount Allowed',
        kind: 'account',
        help: 'Blank nets discounts into revenue.',
      },
      { key: 'cogs_account', label: 'Default Cost of Sales', kind: 'account' },
      {
        key: 'deferred_revenue_account',
        label: 'Deferred Revenue',
        kind: 'account',
      },
      {
        key: 'accrued_revenue_account',
        label: 'Accrued (Unbilled) Revenue',
        kind: 'account',
      },
    ],
  },
  {
    title: 'Sales Taxes',
    icon: 'solar:bill-check-broken',
    description: 'Used when a sales tax code has no GL account of its own.',
    fields: [
      { key: 'output_vat_account', label: 'Output VAT', kind: 'account' },
      {
        key: 'vds_receivable_account',
        label: 'VDS Receivable',
        kind: 'account',
      },
      {
        key: 'ait_receivable_account',
        label: 'AIT Receivable',
        kind: 'account',
      },
    ],
  },
  {
    title: 'Journals & Dimensions',
    icon: 'solar:notebook-broken',
    fields: [
      {
        key: 'sales_journal',
        label: 'Sales Journal',
        kind: 'journal',
        required: true,
      },
      {
        key: 'delivery_journal',
        label: 'Delivery (COGS) Journal',
        kind: 'journal',
        help: 'Blank uses the sales journal.',
      },
      {
        key: 'default_cost_center',
        label: 'Default Cost Center',
        kind: 'costCenter',
      },
    ],
  },
  {
    title: 'Controls',
    icon: 'solar:shield-check-broken',
    fields: [
      {
        key: 'credit_check_mode',
        label: 'Credit Check',
        kind: 'select',
        defaultValue: 'BLOCK',
        options: [
          { value: 'BLOCK', label: 'Block until released' },
          { value: 'WARN', label: 'Warn and continue' },
          { value: 'NONE', label: 'No credit check' },
        ],
      },
      {
        key: 'invoice_policy',
        label: 'Invoice Goods',
        kind: 'select',
        defaultValue: 'ON_DELIVERY',
        options: [
          { value: 'ON_DELIVERY', label: 'Only what has been delivered' },
          { value: 'ON_ORDER', label: 'What has been ordered' },
        ],
      },
      {
        key: 'quotation_validity_days',
        label: 'Quotation Validity (days)',
        kind: 'number',
        defaultValue: '30',
      },
      {
        key: 'max_discount_percent',
        label: 'Max Line Discount %',
        kind: 'number',
        defaultValue: '100',
      },
      {
        key: 'vat_registration_no',
        label: 'Seller BIN (Mushak-6.3)',
        kind: 'text',
        defaultValue: '',
      },
      {
        key: 'vat_registered_address',
        label: 'VAT Registered Address',
        kind: 'text',
        defaultValue: '',
      },
    ],
  },
];

export default function SalesConfigurationPage() {
  return (
    <CompanyConfigPage
      config={SALES_CONFIGURATION_CONFIG}
      featureName="sales-configuration"
      title="Sales Configuration"
      subName="Sales Management"
      setupTitle="Sales Accounting Configuration Setup"
      guideId="sales-configuration"
      api={salesConfigApi}
      sections={SECTIONS}
    />
  );
}
