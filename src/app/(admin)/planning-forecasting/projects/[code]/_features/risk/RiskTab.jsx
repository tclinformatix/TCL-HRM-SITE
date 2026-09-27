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

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const SUB_TABS_KEYS = SUB_TABS.map((t) => t.eventKey)

export default function RiskTab({ projectCode }) {
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'register', { validTabs: SUB_TABS_KEYS })
  const validTab = SUB_TABS.some((t) => t.eventKey === activeTab) ? activeTab : 'register'

  const { loading: permissionsLoading, can } = useModulePermissions('risk-management', [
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
      <CardTabs tabs={SUB_TABS} activeKey={validTab} onSelect={setActiveTab} />
      <CardBody>
        {validTab === 'register' && (
          <RegisterTab
            projectCode={projectCode}
            can={can}
          />
        )}
        {validTab === 'matrix' && <MatrixTab projectCode={projectCode} />}
        {validTab === 'issues' && <IssuesTab projectCode={projectCode} can={can} />}
        {validTab === 'logs' && <LogsTab projectCode={projectCode} can={can} />}
        {validTab === 'lessons' && <LessonsTab projectCode={projectCode} can={can} />}
      </CardBody>
    </Card>
  )
}
