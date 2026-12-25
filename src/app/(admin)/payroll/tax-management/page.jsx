'use client';

import React from 'react';
import { CrudWorkspaceHub } from '@/core';

import { TAX_MANAGEMENT_CONFIG } from './config/module.config';
import { TAX_MANAGEMENT_TABS } from './config/tabs.config';

/**
 * Tax Management Hub (Arch E — Multi-Feature Workspace Hub via CrudWorkspaceHub).
 * Hosts Tax Summary, Tax Brackets, and Manual Tax with per-tab RBAC & URL sync (?tab=).
 */
export default function TaxManagementPage() {
  return (
    <CrudWorkspaceHub
      config={TAX_MANAGEMENT_CONFIG}
      tabs={TAX_MANAGEMENT_TABS}
      tabKey="tab"
      defaultTab="tax-summary"
      preserveParams={['company', 'company_id']}
      companyScope={false}
      cardWrapper={false}
      bodyClassName="pt-3"
    />
  );
}
