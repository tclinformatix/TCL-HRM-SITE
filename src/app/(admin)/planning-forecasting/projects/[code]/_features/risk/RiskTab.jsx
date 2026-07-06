'use client'

import { useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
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

export default function RiskTab({ projectCode, companyId }) {
  const [activeTab, setActiveTab] = useState('register')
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
      threat_type: { default: {}, deps: [projectCode, null, companyId] },
      response_strategy: { default: {}, deps: [projectCode, null, companyId] },
      risk_status: { default: {}, deps: [projectCode, null, companyId] },
      probability_levels: { default: {}, deps: [projectCode, null, companyId] },
      impact_levels: { default: {}, deps: [projectCode, null, companyId] },
      companies: { default: [], deps: [projectCode, null, companyId] },
      portfolio: { default: [], deps: [projectCode, null, companyId] },
      risk_categories: { default: [], deps: [projectCode, null, companyId] },
      employee: { default: [], deps: [projectCode, null, companyId] },
      project_schedules: { default: [], deps: [projectCode, null, companyId] },
      schedule_task: { default: [], deps: [projectCode, scheduleId, companyId] },
    },
    {
      skipMount: true,
      companyId,
    }
  )

  const threatTypeOptions = useOpt(threat_type)
  const responseStrategyOptions = useOpt(response_strategy)
  const riskStatusOptions = useOpt(risk_status)
  const probabilityLevelOptions = useOpt(probability_levels)
  const impactLevelOptions = useOpt(impact_levels)
  const riskCategoryOptions = useOpt(risk_categories, 'id', 'name')
  const employeeOptions = useOpt(employee, 'employee_id', 'employee_full_name')
  const projectScheduleOptions = useOpt(project_schedules, 'id', 'title')
  const scheduleTaskOptions = useOpt(schedule_task, 'id', 'task_name')

  console.log('RiskTab employee options debug:', {
    employee,
    employeeOptions,
    projectCode,
    companyId
  })

  if (!companyId) return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company.</InfoAlert>
  if (permissionsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Checking permissions…</div>
  if (!can.view) return <AccessDeniedView tabName="Risk" />

  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'register' && (
          <RegisterTab
            projectCode={projectCode}
            companyId={companyId}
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
        {activeTab === 'matrix' && <MatrixTab projectCode={projectCode} companyId={companyId} />}
        {activeTab === 'issues' && <IssuesTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'logs' && <LogsTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'lessons' && <LessonsTab projectCode={projectCode} companyId={companyId} can={can} />}
      </CardBody>
    </Card>
  )
}
