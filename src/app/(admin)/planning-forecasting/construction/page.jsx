'use client';

import React from 'react';
import { CrudWorkspaceHub } from '@/core';
import { planningCommonApi } from '../_shared/planningApi';
import { CONSTRUCTION_HUB_CONFIG } from './config/module.config';
import { CONSTRUCTION_FEATURES, CONSTRUCTION_TABS } from './config/tabs.config';

const CONSTRUCTION_COMPANY_SCOPE = {
  utilsApi: planningCommonApi.getUtils,
  urlKey: 'company_id',
  autoSelectFirst: true,
  syncUrl: true,
};

export default function ConstructionPage() {
  return (
    <CrudWorkspaceHub
      config={CONSTRUCTION_HUB_CONFIG}
      features={CONSTRUCTION_FEATURES}
      tabs={CONSTRUCTION_TABS}
      tabKey="tab"
      subTabKey="sub_tab"
      defaultTab="contracts"
      preserveParams={['company_id']}
      companyScope={CONSTRUCTION_COMPANY_SCOPE}
    />
  );
}
