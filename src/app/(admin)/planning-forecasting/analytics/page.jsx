'use client'

import { CrudWorkspaceHub } from '@/core'
import { planningCommonApi } from '../_shared/planningApi'
import { ANALYTICS_CONFIG } from './config/module.config'
import CockpitsView from './components/CockpitsView'
import ReportsView from './components/ReportsView'
import AiView from './components/AiView'

const ANALYTICS_COMPANY_SCOPE = {
  utilsApi: planningCommonApi.getUtils,
  urlKey: 'company_id',
  autoSelectFirst: true,
  syncUrl: true,
}

const ANALYTICS_TABS = [
  { key: 'cockpits', label: 'Cockpits', icon: 'solar:chart-square-broken', component: CockpitsView },
  { key: 'reports', label: 'Reports', icon: 'solar:document-text-broken', component: ReportsView },
  { key: 'ai', label: 'AI Insights', icon: 'solar:magic-stick-3-broken', component: AiView },
]

export default function AnalyticsPage() {
  return (
    <CrudWorkspaceHub
      config={ANALYTICS_CONFIG}
      companyScope={ANALYTICS_COMPANY_SCOPE}
      tabs={ANALYTICS_TABS}
      defaultTab="cockpits"
    />
  )
}
