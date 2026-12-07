'use client';

import { Suspense, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { CrudListPage, useCrudList, useUrlFilter } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import InfoAlert from '@/components/ui/InfoAlert';
import { projectSignatoryApi } from './utils/projectSignatoryApi';
import { PROJECT_SIGNATORY_CONFIG } from './config/module.config';
import { PROJECT_SIGNATORY_DETAIL_CONFIG } from './config/detail.config';
import { buildProjectSignatoryFormConfig } from './config/form.config';
import { useProjectSignatoryTableConfig } from './hooks/useProjectSignatoryTableConfig';

function ProjectSignatoryContent() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  // Support legacy `?project=` query param redirects from Project Details by syncing to `project_pk`
  useEffect(() => {
    const legacyProject = searchParams.get('project');
    const currentPk = searchParams.get('project_pk');
    if (legacyProject && !currentPk) {
      patchUrl({ project_pk: legacyProject }, ['project']);
    }
  }, [searchParams, patchUrl]);

  const crud = useCrudList(PROJECT_SIGNATORY_CONFIG, projectSignatoryApi);
  const { columns } = useProjectSignatoryTableConfig();

  const selectedProjectCode = crud.filterValues?.project_pk || '';
  const formConfig = useMemo(
    () => buildProjectSignatoryFormConfig(selectedProjectCode),
    [selectedProjectCode]
  );

  return (
    <CrudListPage
      config={PROJECT_SIGNATORY_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={formConfig}
      detailConfig={PROJECT_SIGNATORY_DETAIL_CONFIG}
      createLabel="Create Layer"
      titleIcon="solar:user-speak-broken"
      tableTitle="Project Signatory Layers"
      beforeTable={
        !selectedProjectCode ? (
          <InfoAlert className="mb-3">
            <strong>How project signatory layers work:</strong> Each Project has ordered approval
            layers. Layer 1 approves first, then Layer 2, and so on. Select a{' '}
            <strong>Company</strong>, then a <strong>Project</strong> to view and manage its
            signatory layers.
          </InfoAlert>
        ) : null
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        emptyText: !selectedProjectCode
          ? 'Select a Project to load signatory layers.'
          : 'No Signatory Layers Found.',
        selectCompanyText: 'Select A Company To Load Project Signatory Layers.',
      }}
    />
  );
}

export default function ProjectSignatoryPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Project Signatory"
          message="Loading project signatory layers..."
        />
      }
    >
      <ProjectSignatoryContent />
    </Suspense>
  );
}
