'use client';

import { useMemo } from 'react';
import { CrudTabs, FEATURE_KEYS, useFeaturePermissions } from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { STOCK_ADJUSTMENT_CONFIG } from '../config/module.config';
import { PHYSICAL_COUNT_CONFIG } from '../../physical-count/config/module.config';
import PhysicalCountTab from './PhysicalCountTab';
import StockAdjustmentTab from './StockAdjustmentTab';

export function StockAdjustmentManagement() {
  const { loading: pcLoading, can: pcCan } = useFeaturePermissions(PHYSICAL_COUNT_CONFIG, ['view']);
  const { loading: adjLoading, can: adjCan } = useFeaturePermissions(STOCK_ADJUSTMENT_CONFIG, [
    'view',
  ]);

  const tabs = useMemo(
    () => [
      {
        key: 'physical-count',
        label: 'Physical Count',
        icon: 'solar:checklist-broken',
        permission: 'view',
        feature: FEATURE_KEYS.PHYSICAL_COUNT,
        component: PhysicalCountTab,
      },
      {
        key: 'adjustment',
        label: 'Stock Adjustment',
        icon: 'solar:document-text-broken',
        permission: 'view',
        feature: FEATURE_KEYS.STOCK_ADJUSTMENT,
        component: StockAdjustmentTab,
      },
    ],
    []
  );

  if (pcLoading || adjLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Stock Adjustment & Count"
        message="Checking permissions…"
      />
    );
  }

  if (!pcCan?.view && !adjCan?.view) {
    return <AccessDeniedView featureName="Stock Adjustment & Count" card />;
  }

  return (
    <CrudTabs
      tabs={tabs}
      tabKey="tab"
      defaultTab="physical-count"
      preserveParams={['company_id', 'company']}
      can={{ view: Boolean(pcCan?.view || adjCan?.view) }}
    />
  );
}

export default StockAdjustmentManagement;
