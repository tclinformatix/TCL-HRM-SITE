'use client'

import { Card, CardBody, Spinner } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useTabState from '@/hooks/useTabState'

// Import Tab Components
import RegisterTab from './components/tabs/RegisterTab'
import MatrixTab from './components/tabs/MatrixTab'
import IssuesTab from './components/tabs/IssuesTab'
import LogsTab from './components/tabs/LogsTab'
import LessonsTab from './components/tabs/LessonsTab'

const SUB_TABS = [
  { eventKey: 'register', label: 'Register', icon: 'solar:danger-triangle-broken' },
  { eventKey: 'matrix', label: 'Matrix & Exposure', icon: 'solar:fire-broken' },
  { eventKey: 'issues', label: 'Issues', icon: 'solar:bug-broken' },
  { eventKey: 'logs', label: 'Assumptions / Constraints', icon: 'solar:clipboard-list-broken' },
  { eventKey: 'lessons', label: 'Lessons', icon: 'solar:lightbulb-broken' },
]

export default function RiskTab({ projectCode }) {
  const [activeTab, setActiveTab] = useTabState('subTab', 'register')

  const { loading: permissionsLoading, can } = useModulePermissions('project-risk', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  if (permissionsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Checking permissions…</div>
  if (!can.view) return <AccessDeniedView tabName="Risk" />

  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'register' && (
          <RegisterTab
            projectCode={projectCode}
            can={can}
          />
        )}
        {activeTab === 'matrix' && <MatrixTab projectCode={projectCode} />}
        {activeTab === 'issues' && <IssuesTab projectCode={projectCode} can={can} />}
        {activeTab === 'logs' && <LogsTab projectCode={projectCode} can={can} />}
        {activeTab === 'lessons' && <LessonsTab projectCode={projectCode} can={can} />}
      </CardBody>
    </Card>
  )
}
