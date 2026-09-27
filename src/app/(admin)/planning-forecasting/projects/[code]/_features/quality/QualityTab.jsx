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

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const SUB_TABS_KEYS = SUB_TABS.map((t) => t.eventKey)

const QualityTab = ({ projectCode }) => {
  const [activeTab, setActiveTab] = useTabState('sub_tab', 'defects', { validTabs: SUB_TABS_KEYS })
  const validTab = SUB_TABS.some((t) => t.eventKey === activeTab) ? activeTab : 'defects'

  const { loading: permissionsLoading, can } = useModulePermissions('quality-planning', [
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

  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={validTab} onSelect={setActiveTab} />
      <CardBody>
        {validTab === 'defects' && <DefectsTab projectCode={projectCode} can={can} />}
        {validTab === 'ncrs' && <NcrsTab projectCode={projectCode} can={can} />}
        {validTab === 'kpis' && <KpisTab projectCode={projectCode} can={can} />}
      </CardBody>
    </Card>
  )
}

export default QualityTab
