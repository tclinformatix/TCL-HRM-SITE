'use client';

import React, { useMemo } from 'react';
import { CrudConfigPage } from '@/core';
import { PAYROLL_SETTINGS_CONFIG } from './config/module.config';
import { buildPayrollSettingsFormConfig } from './config/form.config';
import { payrollSettingsApi } from './utils/payrollSettingsApi';
import DisbursementSettingsCard from './components/DisbursementSettingsCard';
import { AttendancePayRulesTab } from './AttendancePayRulesTab';

/**
 * Payroll Settings (Architecture F — Company-Singleton Configuration via CrudConfigPage).
 * Hosts General Payroll Settings + Disbursement Defaults on the primary tab and
 * Attendance Pay Rules via `extraTabs` (?tab=attendance-rules).
 */
export default function PayrollSettingsPage() {
  const extraTabs = useMemo(
    () => [
      {
        key: 'attendance-rules',
        label: 'Attendance Pay Rules',
        icon: 'solar:calendar-mark-broken',
        render: ({ companyId, companies }) => (
          <AttendancePayRulesTab
            key={companyId}
            isTab
            companyId={companyId}
            parentCompanies={companies}
          />
        ),
      },
    ],
    []
  );

  return (
    <CrudConfigPage
      config={PAYROLL_SETTINGS_CONFIG}
      api={payrollSettingsApi}
      formConfig={buildPayrollSettingsFormConfig}
      title="Payroll Settings"
      subName="Payroll"
      setupTitle="General Payroll Settings"
      setupIcon="solar:settings-broken"
      defaultTabKey="general"
      defaultTabLabel="General"
      defaultTabIcon="solar:settings-broken"
      tabKey="tab"
      allowDelete
      autoEnterEditOnEmpty={false}
      editLabel="Edit Settings"
      initLabel="Configure Payroll Settings"
      saveLabel="Save Settings"
      emptyTitle="Initialize Payroll Settings"
      emptyMessage="Payroll rules, payment dates, tax options, and overtime calculations have not been configured for this company yet. Set them up now to enable salary processing."
      deleteConfirmMessage="Resetting deletes this company's payroll settings and returns it to Pending Configuration."
      saveSuccessMessage="Payroll settings saved successfully."
      deleteSuccessMessage="Payroll settings reset successfully."
      afterFields={({ companyId, can, isEditing }) =>
        !isEditing ? (
          <DisbursementSettingsCard
            companyId={companyId}
            canUpdate={Boolean(can?.update || can?.create)}
          />
        ) : null
      }
      extraTabs={extraTabs}
    />
  );
}
