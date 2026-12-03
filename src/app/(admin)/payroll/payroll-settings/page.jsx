'use client';

import React from 'react';
import { CrudTabs, FEATURE_KEYS, ModuleGuard, PageTitle, useFeaturePermissions } from '@/core';
import { usePermissionStore } from '@/context/PermissionsStore';

import { PAYROLL_SETTINGS_CONFIG } from './config/module.config';
import { GeneralPayrollSettingsTab } from './GeneralPayrollSettingsTab';
import { AttendancePayRulesTab } from './AttendancePayRulesTab';

const PAYROLL_SETTINGS_TABS = [
  {
    key: 'general',
    label: 'General',
    icon: 'solar:settings-broken',
    feature: FEATURE_KEYS.PAYROLL_SETTINGS,
    permission: 'view',
    component: GeneralPayrollSettingsTab,
  },
  {
    key: 'attendance-rules',
    label: 'Attendance Pay Rules',
    icon: 'solar:calendar-mark-broken',
    feature: FEATURE_KEYS.PAYROLL_SETTINGS,
    permission: 'view',
    component: AttendancePayRulesTab,
  },
];

/**
 * Payroll Settings Hub (Archetype B — Multi-CRUD Tabbed Hub via CrudTabs).
 * Hosts General Payroll Settings and Attendance Pay Rules with URL sync (?tab=).
 */
export default function PayrollSettingsPage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(PAYROLL_SETTINGS_CONFIG, [
    'view',
  ]);
  const { isLoading: storeLoading } = usePermissionStore();

  return (
    <ModuleGuard
      config={PAYROLL_SETTINGS_CONFIG}
      can={can}
      loading={permissionsLoading || storeLoading}
    >
      <PageTitle title={PAYROLL_SETTINGS_CONFIG.title} />

      <CrudTabs
        tabs={PAYROLL_SETTINGS_TABS}
        tabKey="tab"
        defaultTab="general"
        preserveParams={['company', 'company_id']}
        can={can}
        cardWrapper={false}
        bodyClassName="pt-3"
      />
    </ModuleGuard>
  );
}
