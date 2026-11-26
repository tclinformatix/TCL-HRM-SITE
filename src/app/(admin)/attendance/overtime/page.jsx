'use client';

import React from 'react';
import PageTitle from '@/components/ui/PageTitle';
import { ModuleGuard, CrudTabs, useFeaturePermissions } from '@/core';
import { usePermissionStore } from '@/context/PermissionsStore';
import { OVERTIME_HUB_CONFIG, OVERTIME_TABS } from './config/module.config';

/**
 * Overtime Management Hub Page (Archetype B — Multi-CRUD Tabbed Hub).
 * Hosts Overtime Type and Overtime Record tabs with URL sync (?tab=)
 * and independent per-tab RBAC permission resolution via CrudTabs.
 */
export default function OvertimeManagementPage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(OVERTIME_HUB_CONFIG);
  const { isLoading: storeLoading } = usePermissionStore();

  return (
    <ModuleGuard
      config={OVERTIME_HUB_CONFIG}
      can={can}
      loading={permissionsLoading || storeLoading}
    >
      <PageTitle title={OVERTIME_HUB_CONFIG.title} />

      <CrudTabs
        tabs={OVERTIME_TABS}
        tabKey="tab"
        defaultTab="overtime-type"
        preserveParams={['company_id', 'company']}
        can={can}
        cardWrapper={false}
        bodyClassName="pt-3"
      />
    </ModuleGuard>
  );
}
