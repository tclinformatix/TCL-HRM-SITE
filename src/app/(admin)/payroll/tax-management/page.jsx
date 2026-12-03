'use client';

import React from 'react';
import { CrudTabs, FEATURE_KEYS, ModuleGuard, PageTitle, useFeaturePermissions } from '@/core';
import { usePermissionStore } from '@/context/PermissionsStore';

import { TAX_MANAGEMENT_CONFIG } from './config/module.config';
import { TaxSummaryTab } from '../tax-summary/TaxSummaryTab';
import { TaxBracketsTab } from '../tax-brackets/TaxBracketsTab';
import { ManualTaxTab } from '../manual-tax/ManualTaxTab';

const TAX_MANAGEMENT_TABS = [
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

/**
 * Tax Management Hub (Archetype B — Multi-CRUD Tabbed Hub via CrudTabs).
 * Hosts Tax Summary, Tax Brackets, and Manual Tax with per-tab RBAC & URL sync (?tab=).
 */
export default function TaxManagementPage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(TAX_MANAGEMENT_CONFIG);
  const { isLoading: storeLoading } = usePermissionStore();

  return (
    <ModuleGuard
      config={TAX_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading || storeLoading}
    >
      <PageTitle title={TAX_MANAGEMENT_CONFIG.title} subName={TAX_MANAGEMENT_CONFIG.subName} />

      <CrudTabs
        tabs={TAX_MANAGEMENT_TABS}
        tabKey="tab"
        defaultTab="tax-summary"
        preserveParams={['company', 'company_id']}
        can={can}
        cardWrapper={false}
        bodyClassName="pt-3"
      />
    </ModuleGuard>
  );
}
