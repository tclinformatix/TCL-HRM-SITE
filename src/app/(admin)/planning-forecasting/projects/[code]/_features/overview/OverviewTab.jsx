'use client';

import { Col, Row } from 'react-bootstrap';
import { FEATURE_KEYS, useWorkspaceScope } from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import PlanningProfileCard from './components/PlanningProfileCard';
import StrategicAlignmentCard from './components/StrategicAlignmentCard';
import { projectsApi } from '../../../utils/projectsApi';

export default function OverviewTab({
  projectCode: propProjectCode,
  profile: propProfile,
  loading: propLoading,
  noProfile: propNoProfile,
  loadProfile: propLoadProfile,
}) {
  const { projectCode: scopeProjectCode, scope, can, canByFeature } = useWorkspaceScope();
  const projectCode = propProjectCode || scopeProjectCode;
  const profile = propProfile !== undefined ? propProfile : scope?.profile;
  const loading = propLoading !== undefined ? propLoading : Boolean(scope?.loading);
  const noProfile = propNoProfile !== undefined ? propNoProfile : Boolean(scope?.noProfile);
  const loadProfile = propLoadProfile || scope?.loadProfile;
  const effectiveCan = canByFeature?.[FEATURE_KEYS.PLANNING_SCHEDULE] || can;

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
      priority_levels: { default: {}, deps: [projectCode] },
      health_statuses: { default: {}, deps: [projectCode] },
      programs: { default: [], deps: [projectCode] },
      categories: { default: [], deps: [projectCode] },
      business_units: { default: [], deps: [projectCode] },
      strategic_goals: { default: [], deps: [projectCode] },
    },
    { skipMount: true }
  );

  const priorityOptions = useOpt(priority_levels);
  const healthOptions = useOpt(health_statuses);
  const programOptions = useOpt(programs, 'id', 'name');
  const categoryOptions = useOpt(categories, 'id', 'name');
  const businessUnitOptions = useOpt(business_units, 'id', 'name');
  const goalOptions = useOpt(strategic_goals, 'id', 'title');

  if (loading) {
    return <div className="text-center py-5 text-muted">Loading project…</div>;
  }

  return (
    <Row className="g-3">
      <Col lg={6}>
        <PlanningProfileCard
          projectCode={projectCode}
          profile={profile}
          noProfile={noProfile}
          can={effectiveCan}
          loadProfile={loadProfile}
          priorityOptions={priorityOptions}
          healthOptions={healthOptions}
          programOptions={programOptions}
          categoryOptions={categoryOptions}
          businessUnitOptions={businessUnitOptions}
        />
      </Col>

      <Col lg={6}>
        <StrategicAlignmentCard
          projectCode={projectCode}
          profile={profile}
          can={effectiveCan}
          loadProfile={loadProfile}
          goalOptions={goalOptions}
        />
      </Col>
    </Row>
  );
}
