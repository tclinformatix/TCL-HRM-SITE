'use client'

import { useState } from 'react'
import { Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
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

const SiteTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-site')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'dpr', {
    preserveParams: ['company_id', 'tab'],
  })
  const [project, setProject] = useState('')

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
      <Row className="g-2 align-items-end mb-3">
        <Col xs={12} sm={6} md={4}>
          <Form.Label className="mb-1 small">Project filter</Form.Label>
          <UniversalSearchableDropdown
            options={[{ value: '', label: 'All projects' }, ...projectOptions]}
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
          {activeTab === 'dpr' && (
            <DprTab
              companyId={companyId}
              project={project}
              projectOptions={projectOptions}
              can={can}
            />
          )}
          {activeTab === 'equipment' && (
            <EquipmentTab
              companyId={companyId}
              project={project}
              projectOptions={projectOptions}
              can={can}
            />
          )}
          {activeTab === 'reconciliation' && (
            <ReconciliationTab
              companyId={companyId}
              project={project}
              projectOptions={projectOptions}
              can={can}
            />
          )}
          {activeTab === 'norms' && (
            <NormsTab
              companyId={companyId}
              projectOptions={projectOptions}
              can={can}
            />
          )}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

export default SiteTab
