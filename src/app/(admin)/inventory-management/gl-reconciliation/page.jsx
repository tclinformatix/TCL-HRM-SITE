'use client';

import { Suspense, useMemo } from 'react';
import { CrudTabs, FEATURE_KEYS, PageTitle, useFeaturePermissions } from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { GL_RECONCILIATION_CONFIG } from './config/module.config';
import PreviewTab from './components/PreviewTab';
import ReconciliationListTab from './components/ReconciliationListTab';
import ControlAccountsTab from './components/ControlAccountsTab';

function GLReconciliationWorkspace() {
  const { loading, can } = useFeaturePermissions(GL_RECONCILIATION_CONFIG, ['view']);

  const tabs = useMemo(
    () => [
      {
        key: 'preview',
        label: 'Live Position',
        icon: 'solar:chart-square-broken',
        permission: 'view',
        feature: FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
        component: PreviewTab,
      },
      {
        key: 'reconciliations',
        label: 'Reconciliations',
        icon: 'solar:clipboard-check-broken',
        permission: 'view',
        feature: FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
        component: ReconciliationListTab,
      },
      {
        key: 'control-accounts',
        label: 'Control Accounts',
        icon: 'solar:wallet-money-broken',
        permission: 'view',
        feature: FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
        component: ControlAccountsTab,
      },
    ],
    []
  );

  if (loading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Inventory GL Reconciliation"
        message="Checking permissions…"
      />
    );
  }

  if (!can?.view) {
    return <AccessDeniedView featureName="Inventory GL Reconciliation" card />;
  }

  return (
    <CrudTabs
      tabs={tabs}
      tabKey="tab"
      defaultTab="preview"
      preserveParams={['company_id', 'company']}
      can={can}
    />
  );
}

export default function GLReconciliationPage() {
  return (
    <>
      <PageTitle title="Inventory GL Reconciliation" />
      <Suspense
        fallback={
          <LoadingComponent
            subName="Inventory Management"
            title="Inventory GL Reconciliation"
            message="Loading reconciliation workspace…"
          />
        }
      >
        <GLReconciliationWorkspace />
      </Suspense>
    </>
  );
}
