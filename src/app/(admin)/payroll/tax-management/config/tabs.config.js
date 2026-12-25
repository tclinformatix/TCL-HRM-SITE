import { FEATURE_KEYS } from '@/core';
import { TaxSummaryTab } from '../../tax-summary/TaxSummaryTab';
import { TaxBracketsTab } from '../../tax-brackets/TaxBracketsTab';
import { ManualTaxTab } from '../../manual-tax/ManualTaxTab';

export const TAX_MANAGEMENT_TABS = [
  {
    key: 'tax-summary',
    label: 'Tax Summary',
    icon: 'solar:pie-chart-broken',
    feature: FEATURE_KEYS.TAX_SUMMARY,
    permission: 'view',
    component: TaxSummaryTab,
  },
  {
    key: 'tax-brackets',
    label: 'Tax Brackets',
    icon: 'solar:layers-minimalistic-broken',
    feature: FEATURE_KEYS.TAX_BRACKETS,
    permission: 'view',
    component: TaxBracketsTab,
  },
  {
    key: 'manual-tax',
    label: 'Manual Tax',
    icon: 'solar:pen-new-square-broken',
    feature: FEATURE_KEYS.MANUAL_TAX,
    permission: 'view',
    component: ManualTaxTab,
  },
];
