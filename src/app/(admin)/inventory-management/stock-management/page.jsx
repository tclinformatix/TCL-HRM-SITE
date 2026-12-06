'use client';

import { Suspense, useMemo } from 'react';
import { CrudTabs, FEATURE_KEYS, PageTitle, useFeaturePermissions } from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import LoadingComponent from '@/components/ui/LoadingComponent';
import {
  STOCK_ANALYTICS_CONFIG,
  STOCK_BALANCE_CONFIG,
  STOCK_LEDGER_CONFIG,
} from './config/module.config';
import StockBalanceTab from './components/StockBalanceTab';
import StockLedgerTab from './components/StockLedgerTab';
import StockAnalyticsTab from './components/StockAnalyticsTab';

function StockManagementHubContent() {
  const { loading: balanceLoading, can: balanceCan } = useFeaturePermissions(
    STOCK_BALANCE_CONFIG,
    ['view']
  );
  const { loading: ledgerLoading, can: ledgerCan } = useFeaturePermissions(
    STOCK_LEDGER_CONFIG,
    ['view']
  );
  const { loading: analyticsLoading, can: analyticsCan } = useFeaturePermissions(
    STOCK_ANALYTICS_CONFIG,
    ['view']
  );

  const tabs = useMemo(
    () => [
      {
        key: 'balance',
        label: 'Warehouse Stock Balance',
        icon: 'solar:box-minimalistic-broken',
        permission: 'view',
        feature: FEATURE_KEYS.WAREHOUSE_STOCK_BALANCE,
        component: StockBalanceTab,
      },
      {
        key: 'ledger',
        label: 'Inventory Stock Ledger',
        icon: 'solar:book-2-broken',
        permission: 'view',
        feature: FEATURE_KEYS.INVENTORY_STOCK_LEDGER,
        component: StockLedgerTab,
      },
      {
        key: 'analytics',
        label: 'Stock Analytics',
        icon: 'solar:chart-2-broken',
        permission: 'view',
        feature: FEATURE_KEYS.STOCK_ANALYTICS,
        component: StockAnalyticsTab,
      },
    ],
    []
  );

  if (balanceLoading || ledgerLoading || analyticsLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Stock Management"
        message="Checking permissions…"
      />
    );
  }

  if (!balanceCan?.view && !ledgerCan?.view && !analyticsCan?.view) {
    return <AccessDeniedView featureName="Stock Management" card />;
  }

  return (
    <CrudTabs
      tabs={tabs}
      tabKey="tab"
      defaultTab="balance"
      preserveParams={['company_id', 'company']}
      can={{ view: Boolean(balanceCan?.view || ledgerCan?.view || analyticsCan?.view) }}
    />
  );
}

export default function StockManagementPage() {
  return (
    <>
      <PageTitle title="Stock Management" />
      <Suspense
        fallback={
          <LoadingComponent
            subName="Inventory Management"
            title="Stock Management"
            message="Loading stock workspace…"
          />
        }
      >
        <StockManagementHubContent />
      </Suspense>
    </>
  );
}
