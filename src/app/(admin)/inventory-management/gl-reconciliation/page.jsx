'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { CrudWorkspaceHub, FEATURE_KEYS } from '@/core';
import { GL_RECONCILIATION_CONFIG } from './config/module.config';

const PreviewTab = dynamic(() => import('./components/PreviewTab'), { ssr: false });
const ReconciliationListTab = dynamic(() => import('./components/ReconciliationListTab'), { ssr: false });
const ControlAccountsTab = dynamic(() => import('./components/ControlAccountsTab'), { ssr: false });

const GL_RECON_FEATURES = {
  [FEATURE_KEYS.INVENTORY_GL_RECONCILIATION]: ['view', 'create', 'update', 'approve', 'export'],
};

const GL_RECON_TABS = [
  {
    key: 'preview',
    label: 'Live Position',
    icon: 'solar:chart-square-broken',
    feature: FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
    permission: 'view',
    component: PreviewTab,
  },
  {
    key: 'reconciliations',
    label: 'Reconciliations',
    icon: 'solar:clipboard-check-broken',
    feature: FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
    permission: 'view',
    component: ReconciliationListTab,
  },
  {
    key: 'control-accounts',
    label: 'Control Accounts',
    icon: 'solar:wallet-money-broken',
    feature: FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
    permission: 'view',
    component: ControlAccountsTab,
  },
];

export default function GLReconciliationPage() {
  return (
    <CrudWorkspaceHub
      config={GL_RECONCILIATION_CONFIG}
      features={GL_RECON_FEATURES}
      title="Inventory GL Reconciliation"
      subName="Inventory Management"
      tabs={GL_RECON_TABS}
      tabKey="tab"
      defaultTab="preview"
      preserveParams={['company_id', 'company']}
      bodyClassName="pt-2 px-0 pb-0"
    />
  );
}
