'use client';

import React from 'react';
import { CrudWorkspaceHub } from '@/core';
import { HOLIDAY_HUB_CONFIG, HOLIDAY_TABS } from './config/module.config';

/**
 * Holiday Management Hub Page (Arch E — Multi-Feature Workspace Hub via CrudWorkspaceHub).
 * Hosts Company Holiday and Employee Specific Holiday tabs with URL sync (?tab=)
 * and independent per-tab RBAC permission resolution.
 */
export default function HolidayManagementPage() {
  return (
    <CrudWorkspaceHub
      config={HOLIDAY_HUB_CONFIG}
      tabs={HOLIDAY_TABS}
      tabKey="tab"
      defaultTab="company-holiday"
      preserveParams={['company_id', 'company']}
      companyScope={false}
      cardWrapper={false}
      bodyClassName="pt-3"
    />
  );
}
