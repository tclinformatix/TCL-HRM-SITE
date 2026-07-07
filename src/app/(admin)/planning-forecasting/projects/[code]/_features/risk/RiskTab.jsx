'use client'

import { useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import useTabState from '@/hooks/useTabState'
import { riskApi } from './utils/riskApi'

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
  const [scheduleId, setScheduleId] = useState('')

  const { loading: permissionsLoading, can } = useModulePermissions('project-risk', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  // Fetch dropdown data using the useModuleUtils hook with skipMount: true
  const {
    threat_type = {},
    response_strategy = {},
    risk_status = {},
    probability_levels = {},
    impact_levels = {},
    risk_categories = [],
    employee = [],
    project_schedules = [],
    schedule_task = [],
  } = useModuleUtils(
    riskApi.utils,
    {
      threat_type: { default: {}, deps: [projectCode, null] },
      response_strategy: { default: {}, deps: [projectCode, null] },
      risk_status: { default: {}, deps: [projectCode, null] },
      probability_levels: { default: {}, deps: [projectCode, null] },
      impact_levels: { default: {}, deps: [projectCode, null] },
      companies: { default: [], deps: [projectCode, null] },
      portfolio: { default: [], deps: [projectCode, null] },
      risk_categories: { default: [], deps: [projectCode, null] },
      employee: { default: [], deps: [projectCode, null] },
      project_schedules: { default: [], deps: [projectCode, null] },
      schedule_task: { default: [], deps: [projectCode, scheduleId] },
    },
    {
      skipMount: true,
    }
  )

  const threatTypeOptions = useOpt(threat_type)
  const responseStrategyOptions = useOpt(response_strategy)
  const riskStatusOptions = useOpt(risk_status)
  const probabilityLevelOptions = useOpt(probability_levels)
  const impactLevelOptions = useOpt(impact_levels)
  const riskCategoryOptions = useOpt(risk_categories, 'id', (c) => `${c.name} (${c.code})`)
  const employeeOptions = useOpt(employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const projectScheduleOptions = useOpt(project_schedules, 'id', 'title')
  const scheduleTaskOptions = useOpt(schedule_task, 'id', 'task_name')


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
            threatTypeOptions={threatTypeOptions}
            responseStrategyOptions={responseStrategyOptions}
            riskStatusOptions={riskStatusOptions}
            probabilityLevelOptions={probabilityLevelOptions}
            impactLevelOptions={impactLevelOptions}
            riskCategoryOptions={riskCategoryOptions}
            employeeOptions={employeeOptions}
            projectScheduleOptions={projectScheduleOptions}
            scheduleTaskOptions={scheduleTaskOptions}
            setScheduleId={setScheduleId}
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
