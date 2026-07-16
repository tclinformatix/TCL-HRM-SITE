'use client'

import { useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useTabState from '@/hooks/useTabState'

import DprTab from './dpr/DprTab'
import EquipmentTab from './equipment/EquipmentTab'
import ReconciliationTab from './reconciliation/ReconciliationTab'
import NormsTab from './norms/NormsTab'

const SUB_TABS = [
  { eventKey: 'dpr', label: 'Daily Progress', icon: 'solar:notebook-broken' },
  { eventKey: 'equipment', label: 'Equipment', icon: 'solar:wheel-broken' },
  { eventKey: 'reconciliation', label: 'Material Recon', icon: 'solar:scale-broken' },
  { eventKey: 'norms', label: 'Productivity', icon: 'solar:graph-new-broken' },
]

const SiteTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-site')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'dpr', {
    preserveParams: ['company_id', 'tab'],
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Site Execution" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Site Execution"
      message="Checking permissions…"
    >
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'dpr' && <DprTab companyId={companyId} />}
          {activeTab === 'equipment' && <EquipmentTab companyId={companyId} />}
          {activeTab === 'reconciliation' && <ReconciliationTab companyId={companyId} />}
          {activeTab === 'norms' && <NormsTab companyId={companyId} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

export default SiteTab
