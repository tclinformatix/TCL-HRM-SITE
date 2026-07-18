'use client'

import { useState } from 'react'
import { Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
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

const WipTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('planning-wip')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'ledger', {
    preserveParams: ['company_id', 'tab'],
  })
  const [project, setProject] = useState('')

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
      <Row className="g-2 align-items-end mb-3">
        <Col xs={12} sm={6} md={4}>
          <Form.Label className="mb-1 small">Project</Form.Label>
          <UniversalSearchableDropdown
            options={[
              {
                value: '',
                label: 'All projects'
              },
              ...projectOptions
            ]}
            value={project}
            onChange={(e) => setProject(e.target.value)}
            placeholder="All projects"
            showIcon={false}
          />
        </Col>
      </Row>
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'ledger' && <LedgerTab project={project} companyId={companyId} />}
          {activeTab === 'relief' && (
            <ReliefTab
              project={project}
              projectOptions={projectOptions}
              companyId={companyId}
              can={can}
            />
          )}
          {activeTab === 'report' && <ReportTab project={project} companyId={companyId} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

export default WipTab
