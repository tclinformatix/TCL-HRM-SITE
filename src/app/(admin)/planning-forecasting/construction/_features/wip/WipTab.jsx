'use client'

import { useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useTabState from '@/hooks/useTabState'

import LedgerTab from './ledger/LedgerTab'
import ReliefTab from './relief/ReliefTab'
import ReportTab from './report/ReportTab'

const SUB_TABS = [
  {
    eventKey: 'ledger',
    label: 'Balances & Ledger',
    icon: 'solar:notebook-bookmark-broken'
  },
  {
    eventKey: 'relief',
    label: 'Relief Documents',
    icon: 'solar:export-broken'
  },
  {
    eventKey: 'report',
    label: 'WIP Report',
    icon: 'solar:document-medicine-broken'
  },
]

const WipTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('planning-wip')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'ledger', {
    preserveParams: ['company_id', 'tab'],
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="WIP" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="WIP"
      message="Checking permissions…"
    >
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'ledger' && <LedgerTab companyId={companyId} />}
          {activeTab === 'relief' && (
            <ReliefTab
              companyId={companyId}
              can={can}
            />
          )}
          {activeTab === 'report' && <ReportTab companyId={companyId} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

export default WipTab
