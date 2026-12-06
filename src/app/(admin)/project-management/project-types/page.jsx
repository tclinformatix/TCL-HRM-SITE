'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../utils/projectReportApi';
import { projectTypeApi, projectTypeBulkApi } from './utils/projectTypeApi';
import { PROJECT_TYPES_CONFIG } from './config/module.config';
import { useProjectTypeTableConfig } from './hooks/useProjectTypeTableConfig';
import ProjectTypeModal from './modals/ProjectTypeModal';

function ProjectTypesContent() {
  const router = useRouter();
  const crud = useCrudList(PROJECT_TYPES_CONFIG, projectTypeApi);

  const handleProjectsClick = useCallback(
    (row) => {
      const companyId = row?.company?.id || row?.company || crud.company;
      router.push(
        `/project-management/project?company=${encodeURIComponent(companyId || '')}&project_type=${encodeURIComponent(row?.id || '')}`
      );
    },
    [crud.company, router]
  );

  const { columns } = useProjectTypeTableConfig({ onProjectsClick: handleProjectsClick });

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  const bulkUpload = useMemo(
    () => ({
      api: projectTypeBulkApi,
      title: 'Bulk Upload Project Types',
      historyTitle: 'Project Type Bulk Upload History',
    }),
    []
  );

  return (
    <CrudListPage
      config={PROJECT_TYPES_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={ProjectTypeModal}
      createLabel="Create Project Type"
      bulkUpload={bulkUpload}
      titleIcon="solar:folder-with-files-broken"
      tableTitle="Project Types"
      extraActions={
        <ExportButtons
          slug="project-types"
          companyId={crud.company}
          reportApi={projectReportApi}
          filters={{ search: crud.searchText || undefined }}
          canExport={crud.can?.export}
          disabled={!crud.company}
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Project Types.',
      }}
    />
  );
}

export default function ProjectTypesPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Project Types"
          message="Loading project types..."
        />
      }
    >
      <ProjectTypesContent />
    </Suspense>
  );
}
