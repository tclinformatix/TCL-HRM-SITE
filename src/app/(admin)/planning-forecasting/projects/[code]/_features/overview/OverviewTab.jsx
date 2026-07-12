'use client'

import { Row, Col } from 'react-bootstrap'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import PlanningProfileCard from './components/PlanningProfileCard'
import StrategicAlignmentCard from './components/StrategicAlignmentCard'
import { projectsApi } from '../../../utils/projectsApi'

export default function OverviewTab({
  projectCode,
  profile,
  loading,
  noProfile,
  loadProfile,
}) {
  const { loading: permissionsLoading, can } = useModulePermissions('project-overview')

  const {
    priority_levels,
    health_statuses,
    programs,
    categories,
    business_units,
    strategic_goals,
  } = useModuleUtils(
    projectsApi.getUtils,
    {
      priority_levels: {
 default: {},
deps: [projectCode] 
},
      health_statuses: {
 default: {},
deps: [projectCode] 
},
      programs: {
 default: [],
deps: [projectCode] 
},
      categories: {
 default: [],
deps: [projectCode] 
},
      business_units: {
 default: [],
deps: [projectCode] 
},
      strategic_goals: {
 default: [],
deps: [projectCode] 
},
    },
    { skipMount: true }
  )

  const priorityOptions = useOpt(priority_levels)
  const healthOptions = useOpt(health_statuses)
  const programOptions = useOpt(programs, 'id', 'name')
  const categoryOptions = useOpt(categories, 'id', 'name')
  const businessUnitOptions = useOpt(business_units, 'id', 'name')
  const goalOptions = useOpt(strategic_goals, 'id', 'title')

  if (permissionsLoading || loading) {
    return <div className="text-center py-5 text-muted">Loading project…</div>
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Overview" />
  }

  return (
    <Row className="g-3">
      {/* Planning Profile Card */}
      <Col lg={6}>
        <PlanningProfileCard
          projectCode={projectCode}
          profile={profile}
          noProfile={noProfile}
          can={can}
          loadProfile={loadProfile}
          priorityOptions={priorityOptions}
          healthOptions={healthOptions}
          programOptions={programOptions}
          categoryOptions={categoryOptions}
          businessUnitOptions={businessUnitOptions}
        />
      </Col>

      {/* Strategic Alignment Card */}
      <Col lg={6}>
        <StrategicAlignmentCard
          projectCode={projectCode}
          profile={profile}
          can={can}
          loadProfile={loadProfile}
          goalOptions={goalOptions}
        />
      </Col>
    </Row>
  )
}
