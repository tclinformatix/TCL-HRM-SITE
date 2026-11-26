'use client';

import React from 'react';
import PageTitle from '@/components/ui/PageTitle';
import { ModuleGuard, CrudTabs, useFeaturePermissions } from '@/core';
import { usePermissionStore } from '@/context/PermissionsStore';
import { HOLIDAY_HUB_CONFIG, HOLIDAY_TABS } from './config/module.config';

/**
 * Holiday Management Hub Page (Archetype B — Multi-CRUD Tabbed Hub).
 * Hosts Company Holiday and Employee Specific Holiday tabs with URL sync (?tab=)
 * and independent per-tab RBAC permission resolution via CrudTabs.
 */
export default function HolidayManagementPage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(HOLIDAY_HUB_CONFIG);
  const { isLoading: storeLoading } = usePermissionStore();

  return (
    <ModuleGuard
      config={HOLIDAY_HUB_CONFIG}
      can={can}
      loading={permissionsLoading || storeLoading}
    >
      <PageTitle title={HOLIDAY_HUB_CONFIG.title} />

      <CrudTabs
        tabs={HOLIDAY_TABS}
        tabKey="tab"
        defaultTab="company-holiday"
        preserveParams={['company_id', 'company']}
        can={can}
        cardWrapper={false}
        bodyClassName="pt-3"
      />
    </ModuleGuard>
  );
}
