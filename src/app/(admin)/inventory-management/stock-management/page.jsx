'use client';

import React from 'react';
import { CrudWorkspaceHub, FEATURE_KEYS } from '@/core';
import { STOCK_MANAGEMENT_CONFIG } from './config/module.config';
import StockBalanceTab from './components/StockBalanceTab';
import StockLedgerTab from './components/StockLedgerTab';
import StockAnalyticsTab from './components/StockAnalyticsTab';

const STOCK_HUB_TABS = [
  {
    key: 'balance',
    label: 'Warehouse Stock Balance',
    icon: 'solar:box-minimalistic-broken',
    feature: FEATURE_KEYS.WAREHOUSE_STOCK_BALANCE,
    permission: 'view',
    component: StockBalanceTab,
  },
  {
    key: 'ledger',
    label: 'Inventory Stock Ledger',
    icon: 'solar:book-2-broken',
    feature: FEATURE_KEYS.INVENTORY_STOCK_LEDGER,
    permission: 'view',
    component: StockLedgerTab,
  },
  {
    key: 'analytics',
    label: 'Stock Analytics',
    icon: 'solar:chart-2-broken',
    feature: FEATURE_KEYS.STOCK_ANALYTICS,
    permission: 'view',
    component: StockAnalyticsTab,
  },
];

export default function StockManagementPage() {
  return (
    <CrudWorkspaceHub
      config={STOCK_MANAGEMENT_CONFIG}
      title="Stock Management"
      subName="Inventory Management"
      tabs={STOCK_HUB_TABS}
      tabKey="tab"
      defaultTab="balance"
      preserveParams={['company_id', 'company']}
      bodyClassName="p-0"
    />
  );
}
