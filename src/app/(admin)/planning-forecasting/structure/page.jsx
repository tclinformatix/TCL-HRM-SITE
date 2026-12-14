'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { CrudWorkspaceHub } from '@/core';
import { planningCommonApi } from '../_shared/planningApi';
import { STRUCTURE_HUB_CONFIG } from './config/module.config';

const HierarchyTab = dynamic(() => import('./_features/hierarchy/HierarchyTab'), { ssr: false });
const GoalsTab = dynamic(() => import('./_features/goals/GoalsTab'), { ssr: false });
const BusinessUnitsTab = dynamic(() => import('./_features/business-units/BusinessUnitsTab'), { ssr: false });
const CategoriesTab = dynamic(() => import('./_features/categories/CategoriesTab'), { ssr: false });
const TemplatesTab = dynamic(() => import('./_features/templates/TemplatesTab'), { ssr: false });

const STRUCTURE_COMPANY_SCOPE = {
  utilsApi: planningCommonApi.getUtils,
  urlKey: 'company_id',
  autoSelectFirst: true,
  syncUrl: true,
};

const STRUCTURE_TABS = [
  {
    key: 'hierarchy',
    label: 'Hierarchy',
    icon: 'solar:siderbar-broken',
    component: HierarchyTab,
  },
  {
    key: 'goals',
    label: 'Strategic Goals',
    icon: 'solar:target-broken',
    component: GoalsTab,
  },
  {
    key: 'business-units',
    label: 'Business Units',
    icon: 'solar:buildings-3-broken',
    component: BusinessUnitsTab,
  },
  {
    key: 'categories',
    label: 'Categories',
    icon: 'solar:widget-broken',
    component: CategoriesTab,
  },
  {
    key: 'templates',
    label: 'Templates',
    icon: 'solar:copy-broken',
    component: TemplatesTab,
  },
];

export default function StructurePage() {
  return (
    <CrudWorkspaceHub
      config={STRUCTURE_HUB_CONFIG}
      tabs={STRUCTURE_TABS}
      tabKey="tab"
      defaultTab="hierarchy"
      preserveParams={['company_id']}
      companyScope={STRUCTURE_COMPANY_SCOPE}
    />
  );
}
