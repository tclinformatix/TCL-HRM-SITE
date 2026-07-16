'use client'

import { useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useTabState from '@/hooks/useTabState'

import PackagesTab from './packages/PackagesTab'
import WorkOrdersTab from './work_orders/WorkOrdersTab'
import MaterialTab from './material/MaterialTab'

const SUB_TABS = [
  {
 eventKey: 'packages',
label: 'Packages',
icon: 'solar:box-broken' 
},
  {
 eventKey: 'work_orders',
label: 'Work Orders',
icon: 'solar:clipboard-list-broken' 
},
  {
 eventKey: 'material',
label: 'Material to SC',
icon: 'solar:transfer-horizontal-broken' 
},
]

const SubcontractsTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-subcontracts')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'packages')

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Subcontracts" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Subcontracts"
      message="Checking permissions…"
    >
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'packages' && <PackagesTab companyId={companyId} projectOptions={projectOptions} can={can} />}
          {activeTab === 'work_orders' && <WorkOrdersTab companyId={companyId} projectOptions={projectOptions} can={can} />}
          {activeTab === 'material' && <MaterialTab companyId={companyId} can={can} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

export default SubcontractsTab
