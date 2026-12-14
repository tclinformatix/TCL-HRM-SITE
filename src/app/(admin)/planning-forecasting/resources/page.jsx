'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { CrudWorkspaceHub, FEATURE_KEYS, PERMISSIONS } from '@/core';
import { planningCommonApi } from '../_shared/planningApi';
import { RESOURCE_POOL_CONFIG } from './config/module.config';

const ResourcesTab = dynamic(() => import('./components/ResourcesTab'), { ssr: false });
const TeamsTab = dynamic(() => import('./components/TeamsTab'), { ssr: false });
const SkillsTab = dynamic(() => import('./components/SkillsTab'), { ssr: false });
const AllocationTab = dynamic(() => import('./components/AllocationTab'), { ssr: false });
const OptimiserTab = dynamic(() => import('./components/OptimiserTab'), { ssr: false });

const RESOURCE_COMPANY_SCOPE = {
  utilsApi: planningCommonApi.getUtils,
  urlKey: 'company_id',
  autoSelectFirst: true,
  syncUrl: true,
};

const RESOURCE_FEATURES = {
  [FEATURE_KEYS.RESOURCE_PLANNING]: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  [FEATURE_KEYS.RESOURCE_SKILL]: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
};

const RESOURCE_TABS = [
  {
    key: 'resources',
    label: 'Resources',
    icon: 'solar:users-group-rounded-broken',
    feature: FEATURE_KEYS.RESOURCE_PLANNING,
    permission: 'view',
    component: ResourcesTab,
  },
  {
    key: 'teams',
    label: 'Teams',
    icon: 'solar:users-group-two-rounded-broken',
    feature: FEATURE_KEYS.RESOURCE_PLANNING,
    permission: 'view',
    component: TeamsTab,
  },
  {
    key: 'skills',
    label: 'Skills',
    icon: 'solar:medal-star-broken',
    feature: FEATURE_KEYS.RESOURCE_SKILL,
    permission: 'view',
    component: SkillsTab,
  },
  {
    key: 'allocation',
    label: 'Allocation',
    icon: 'solar:fire-broken',
    feature: FEATURE_KEYS.RESOURCE_PLANNING,
    permission: 'view',
    component: AllocationTab,
  },
  {
    key: 'optimiser',
    label: 'Optimiser',
    icon: 'solar:magic-stick-3-broken',
    feature: FEATURE_KEYS.RESOURCE_PLANNING,
    permission: 'view',
    component: OptimiserTab,
  },
];

export default function ResourcePoolPage() {
  return (
    <CrudWorkspaceHub
      config={RESOURCE_POOL_CONFIG}
      features={RESOURCE_FEATURES}
      tabs={RESOURCE_TABS}
      tabKey="tab"
      defaultTab="resources"
      preserveParams={['company_id']}
      companyScope={RESOURCE_COMPANY_SCOPE}
    />
  );
}
