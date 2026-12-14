'use client';

import React from 'react';
import { CrudWorkspaceHub } from '@/core';
import { planningCommonApi } from '../_shared/planningApi';
import { STRUCTURE_HUB_CONFIG } from './config/module.config';
import HierarchyTab from './_features/hierarchy/HierarchyTab';
import GoalsTab from './_features/goals/GoalsTab';
import BusinessUnitsTab from './_features/business-units/BusinessUnitsTab';
import CategoriesTab from './_features/categories/CategoriesTab';
import TemplatesTab from './_features/templates/TemplatesTab';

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
