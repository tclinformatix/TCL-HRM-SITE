'use client'

import { useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import CardTabs from '@/components/ui/CardTabs'
import useTabState from '@/hooks/useTabState'

import IpcTab from './ipc/IpcTab'
import RaTab from './ra/RaTab'
import RevRecTab from './revrec/RevRecTab'

const SUB_TABS = [
  {
 eventKey: 'ipc',
label: 'Client IPC',
icon: 'solar:bill-check-broken' 
},
  {
 eventKey: 'ra',
label: 'Subcontractor RA',
icon: 'solar:bill-cross-broken' 
},
  {
 eventKey: 'revrec',
label: 'POC Revenue',
icon: 'solar:pie-chart-2-broken' 
},
]

const BillingTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-billing')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'ipc', {
    preserveParams: ['company_id', 'tab'],
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Billing (IPC / RA)" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Billing (IPC / RA)"
      message="Checking permissions…"
    >
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'ipc' && <IpcTab companyId={companyId} />}
          {activeTab === 'ra' && <RaTab companyId={companyId} />}
          {activeTab === 'revrec' && <RevRecTab companyId={companyId} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

export default BillingTab
