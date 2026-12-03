'use client';

import React, { useMemo } from 'react';
import {
  CardTabs,
  FEATURE_KEYS,
  ModuleGuard,
  PageTitle,
  useFeaturePermissions,
  useTabState,
} from '@/core';
import { TAX_MANAGEMENT_CONFIG } from './config/module.config';
import { TaxSummaryTab } from '../tax-summary/TaxSummaryTab';
import { TaxBracketsTab } from '../tax-brackets/TaxBracketsTab';
import { ManualTaxTab } from '../manual-tax/ManualTaxTab';

export default function TaxManagementPage() {
  const { loading: pagePermissionsLoading, can: canPage } = useFeaturePermissions(
    TAX_MANAGEMENT_CONFIG
  );
  const { loading: taxSummaryLoading, can: canTaxSummary } = useFeaturePermissions(
    FEATURE_KEYS.TAX_SUMMARY,
    ['view']
  );
  const { loading: bracketsLoading, can: canBrackets } = useFeaturePermissions(
    FEATURE_KEYS.TAX_BRACKETS,
    ['view']
  );
  const { loading: manualTaxLoading, can: canManualTax } = useFeaturePermissions(
    FEATURE_KEYS.MANUAL_TAX,
    ['view']
  );

  const SUB_TABS = useMemo(
    () => [
      {
        eventKey: 'tax-summary',
        label: 'Tax Summary',
        icon: 'solar:pie-chart-broken',
        visible: Boolean(canTaxSummary.view),
      },
      {
        eventKey: 'tax-brackets',
        label: 'Tax Brackets',
        icon: 'solar:list-broken',
        visible: Boolean(canBrackets.view),
      },
      {
        eventKey: 'manual-tax',
        label: 'Manual Tax',
        icon: 'solar:banknote-broken',
        visible: Boolean(canManualTax.view),
      },
    ],
    [canTaxSummary.view, canBrackets.view, canManualTax.view]
  );

  const visibleTabs = useMemo(() => SUB_TABS.filter((t) => t.visible), [SUB_TABS]);
  const defaultTab = visibleTabs[0]?.eventKey || 'tax-summary';
  const [activeTab, setActiveTab] = useTabState('tab', defaultTab);

  const effectiveTab = visibleTabs.some((t) => t.eventKey === activeTab)
    ? activeTab
    : defaultTab;

  const permissionsLoading =
    pagePermissionsLoading || taxSummaryLoading || bracketsLoading || manualTaxLoading;

  return (
    <ModuleGuard config={TAX_MANAGEMENT_CONFIG} can={canPage} loading={permissionsLoading}>
      <PageTitle title={TAX_MANAGEMENT_CONFIG.title} />

      <div className="mb-3">
        <CardTabs tabs={SUB_TABS} activeKey={effectiveTab} onSelect={setActiveTab} />
      </div>

      {effectiveTab === 'tax-summary' && canTaxSummary.view && (
        <div className="mt-3">
          <TaxSummaryTab isTab={true} />
        </div>
      )}

      {effectiveTab === 'tax-brackets' && canBrackets.view && (
        <div className="mt-3">
          <TaxBracketsTab isTab={true} />
        </div>
      )}

      {effectiveTab === 'manual-tax' && canManualTax.view && (
        <div className="mt-3">
          <ManualTaxTab isTab={true} />
        </div>
      )}
    </ModuleGuard>
  );
}
