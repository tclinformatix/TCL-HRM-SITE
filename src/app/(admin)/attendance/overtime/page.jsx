'use client';

import React from 'react';
import { CrudWorkspaceHub } from '@/core';
import { OVERTIME_HUB_CONFIG, OVERTIME_TABS } from './config/module.config';

/**
 * Overtime Management Hub Page (Arch E — Multi-Feature Workspace Hub via CrudWorkspaceHub).
 * Hosts Overtime Type and Overtime Record tabs with URL sync (?tab=)
 * and independent per-tab RBAC permission resolution.
 */
export default function OvertimeManagementPage() {
  return (
    <CrudWorkspaceHub
      config={OVERTIME_HUB_CONFIG}
      tabs={OVERTIME_TABS}
      tabKey="tab"
      defaultTab="overtime-type"
      preserveParams={['company_id', 'company']}
      companyScope={false}
      cardWrapper={false}
      bodyClassName="pt-3"
    />
  );
}
