'use client';

import React, { useMemo } from 'react';
import { ModuleGuard, PageTitle, useFeaturePermissions } from '@/core';
import CardTabs from '@/components/ui/CardTabs';
import useTabState from '@/hooks/useTabState';

import { PAYROLL_SETTINGS_CONFIG } from './config/module.config';
import { GeneralPayrollSettingsTab } from './GeneralPayrollSettingsTab';
import { AttendancePayRulesTab } from './AttendancePayRulesTab';

/**
 * Payroll Settings Hub (`General` + `Attendance Pay Rules`).
 */
export default function PayrollSettingsPage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(PAYROLL_SETTINGS_CONFIG, [
    'view',
  ]);

  const tabs = useMemo(
    () => [
      {
        eventKey: 'general',
        label: 'General',
        icon: 'solar:settings-broken',
        visible: can.view,
      },
      {
        eventKey: 'attendance-rules',
        label: 'Attendance Pay Rules',
        icon: 'solar:calendar-mark-broken',
        visible: can.view,
      },
    ],
    [can.view]
  );

  const [activeTab, setActiveTab] = useTabState('tab', 'general');

  return (
    <ModuleGuard config={PAYROLL_SETTINGS_CONFIG} can={can} loading={permissionsLoading}>
      <PageTitle title="Payroll Settings" />

      <div className="mb-3">
        <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
      </div>

      {activeTab === 'general' && (
        <div className="mt-3">
          <GeneralPayrollSettingsTab isTab />
        </div>
      )}

      {activeTab === 'attendance-rules' && (
        <div className="mt-3">
          <AttendancePayRulesTab isTab />
        </div>
      )}
    </ModuleGuard>
  );
}
