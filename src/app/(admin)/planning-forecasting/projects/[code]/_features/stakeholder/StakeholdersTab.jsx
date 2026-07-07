'use client'

import { Card, CardBody, Spinner } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useTabState from '@/hooks/useTabState'

import RegisterTab from './components/tabs/register/RegisterTab'
import MeetingsTab from './components/tabs/meetings/MeetingsTab'
import DecisionsTab from './components/tabs/decisions/DecisionsTab'
import EscalationsTab from './components/tabs/escalations/EscalationsTab'

const SUB_TABS = [
  { eventKey: 'register', label: 'Register & Matrix', icon: 'solar:users-group-two-rounded-broken' },
  { eventKey: 'meetings', label: 'Meetings', icon: 'solar:videocamera-broken' },
  { eventKey: 'decisions', label: 'Decisions', icon: 'solar:gavel-broken' },
  { eventKey: 'escalations', label: 'Escalations', icon: 'solar:siren-broken' },
]

const StakeholdersTab = ({ projectCode, companyId }) => {
  const [activeTab, setActiveTab] = useTabState('subTab', 'register')

  const { loading: permissionsLoading, can } = useModulePermissions('project-stakeholder', [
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

  if (!can.view) {
    return <AccessDeniedView tabName="Stakeholder" />
  }

  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'register' && <RegisterTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'meetings' && <MeetingsTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'decisions' && <DecisionsTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'escalations' && <EscalationsTab projectCode={projectCode} companyId={companyId} can={can} />}
      </CardBody>
    </Card>
  )
}

export default StakeholdersTab
