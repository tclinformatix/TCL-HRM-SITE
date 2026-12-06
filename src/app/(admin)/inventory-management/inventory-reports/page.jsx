'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { INVENTORY_REPORTS_CONFIG } from './config/module.config';
import { inventoryReportApi } from './utils/inventoryReportApi';
import StockLedgerReport from './components/StockLedgerReport';
import ValuationReport from './components/ValuationReport';
import GLReconciliationReport from './components/GLReconciliationReport';

/**
 * The three pre-existing interactive explorers are mounted as a first-class
 * catalogue group inside the shared `ReportHubPage` engine.
 */
const INTERACTIVE_GROUP = {
  key: 'interactive',
  label: 'Interactive Explorers',
  description: 'Drill-down views for investigating a balance or a movement line by line.',
  icon: 'solar:magnifer-broken',
  reports: [
    {
      slug: 'explorer-ledger',
      title: 'Stock Ledger Explorer',
      description: 'Filterable movement history with running balances.',
      icon: 'solar:clipboard-list-broken',
      interactive: StockLedgerReport,
    },
    {
      slug: 'explorer-valuation',
      title: 'Valuation Explorer',
      description: 'On-hand value with status, category and warehouse rollups.',
      icon: 'solar:chart-square-broken',
      interactive: ValuationReport,
    },
    {
      slug: 'explorer-gl-recon',
      title: 'GL Reconciliation Explorer',
      description: 'Subledger against the general ledger, with the variance.',
      icon: 'solar:wallet-money-broken',
      interactive: GLReconciliationReport,
    },
  ],
};

export default function InventoryReportsPage() {
  return (
    <ReportHubPage
      config={INVENTORY_REPORTS_CONFIG}
      reportApi={inventoryReportApi}
      interactiveGroup={INTERACTIVE_GROUP}
    />
  );
}
