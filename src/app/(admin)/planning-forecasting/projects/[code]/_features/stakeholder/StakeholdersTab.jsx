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

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const SUB_TABS_KEYS = SUB_TABS.map((t) => t.eventKey)

const StakeholdersTab = ({ projectCode }) => {
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'register', { validTabs: SUB_TABS_KEYS })
  const validTab = SUB_TABS.some((t) => t.eventKey === activeTab) ? activeTab : 'register'

  const { loading: permissionsLoading, can } = useModulePermissions('stakeholder-management', [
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
      <CardTabs tabs={SUB_TABS} activeKey={validTab} onSelect={setActiveTab} />
      <CardBody>
        {validTab === 'register' && <RegisterTab projectCode={projectCode} can={can} />}
        {validTab === 'meetings' && <MeetingsTab projectCode={projectCode} can={can} />}
        {validTab === 'decisions' && <DecisionsTab projectCode={projectCode} can={can} />}
        {validTab === 'escalations' && <EscalationsTab projectCode={projectCode} can={can} />}
      </CardBody>
    </Card>
  )
}

export default StakeholdersTab
