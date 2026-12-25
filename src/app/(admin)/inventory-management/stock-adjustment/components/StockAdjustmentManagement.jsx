'use client';

import React from 'react';
import { CrudWorkspaceHub, FEATURE_KEYS } from '@/core';
import PhysicalCountTab from './PhysicalCountTab';
import StockAdjustmentTab from './StockAdjustmentTab';

const STOCK_ADJUSTMENT_HUB_TABS = [
  {
    key: 'physical-count',
    label: 'Physical Count',
    icon: 'solar:checklist-broken',
    feature: FEATURE_KEYS.PHYSICAL_COUNT,
    permission: 'view',
    component: PhysicalCountTab,
  },
  {
    key: 'adjustment',
    label: 'Stock Adjustment',
    icon: 'solar:document-text-broken',
    feature: FEATURE_KEYS.STOCK_ADJUSTMENT,
    permission: 'view',
    component: StockAdjustmentTab,
  },
];

export function StockAdjustmentManagement() {
  return (
    <CrudWorkspaceHub
      title={false}
      subName="Inventory Management"
      accessDeniedTitle="Stock Adjustment & Count"
      guideId="stock-adjustment"
      tabs={STOCK_ADJUSTMENT_HUB_TABS}
      tabKey="tab"
      defaultTab="physical-count"
      preserveParams={['company_id', 'company']}
      bodyClassName="p-0"
    />
  );
}

export default StockAdjustmentManagement;
