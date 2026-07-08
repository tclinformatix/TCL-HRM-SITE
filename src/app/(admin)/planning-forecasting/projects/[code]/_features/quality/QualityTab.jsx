'use client'

import { Card, CardBody, Spinner } from 'react-bootstrap'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useTabState from '@/hooks/useTabState'
import DefectsTab from './components/tabs/DefectsTab'
import NcrsTab from './components/tabs/NcrsTab'
import KpisTab from './components/tabs/KpisTab'

const SUB_TABS = [
  { eventKey: 'defects', label: 'Defects', icon: 'solar:bug-broken' },
  { eventKey: 'ncrs', label: 'NCR / CAPA', icon: 'solar:clipboard-remove-broken' },
  { eventKey: 'kpis', label: 'KPIs', icon: 'solar:chart-square-broken' },
]

const QualityTab = ({ projectCode, companyId }) => {
  const [activeTab, setActiveTab] = useTabState('subTab', 'defects')

  const { loading: permissionsLoading, can } = useModulePermissions('project-quality', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  if (!can.view) return <AccessDeniedView tabName="Quality" />

  if (!companyId) {
    return (
      <InfoAlert variant="info">
        Open this project from the <strong>Projects</strong> list so the workspace knows its company.
      </InfoAlert>
    )
  }

  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'defects' && <DefectsTab companyId={companyId} projectCode={projectCode} can={can} />}
        {activeTab === 'ncrs' && <NcrsTab companyId={companyId} projectCode={projectCode} can={can} />}
        {activeTab === 'kpis' && <KpisTab companyId={companyId} projectCode={projectCode} can={can} />}
      </CardBody>
    </Card>
  )
}

export default QualityTab
