'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, FEATURE_KEYS, useCrudList, useFeaturePermissions } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../utils/projectReportApi';
import { projectApi, projectBulkApi } from './utils/projectApi';
import { PROJECT_CONFIG } from './config/module.config';
import { useProjectTableConfig } from './hooks/useProjectTableConfig';
import ProjectModal from './modals/ProjectModal';

function ProjectContent() {
  const router = useRouter();
  const crud = useCrudList(PROJECT_CONFIG, projectApi);
  const { can: projectTypeCan } = useFeaturePermissions(FEATURE_KEYS.PROJECT_TYPES, ['create']);

  const handleWorksClick = useCallback(
    (row) => {
      const compId = row?.company?.id || row?.company || crud.company;
      router.push(
        `/project-management/project-works?company=${encodeURIComponent(compId || '')}&project_code=${encodeURIComponent(row?.project_code || '')}`
      );
    },
    [crud.company, router]
  );

  const { columns } = useProjectTableConfig({ onWorksClick: handleWorksClick });

  const actions = useMemo(
    () => [
      { key: 'view', label: 'Project Works' },
      { key: 'edit' },
      { key: 'delete' },
      { key: 'history' },
    ],
    []
  );

  const bulkUpload = useMemo(
    () => ({
      api: projectBulkApi,
      title: 'Bulk Upload Projects',
      historyTitle: 'Project Bulk Upload History',
    }),
    []
  );

  const createModalProps = useMemo(
    () => ({
      companyId: crud.company,
      canCreateProjectType: Boolean(projectTypeCan?.create),
    }),
    [crud.company, projectTypeCan?.create]
  );

  const editModalProps = useMemo(
    () => ({
      companyId: crud.company,
    }),
    [crud.company]
  );

  return (
    <CrudListPage
      config={PROJECT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={ProjectModal}
      EditModal={ProjectModal}
      createModalProps={createModalProps}
      editModalProps={editModalProps}
      createLabel="Create Project"
      bulkUpload={bulkUpload}
      titleIcon="solar:buildings-2-broken"
      tableTitle="Projects"
      extraActions={
        <ExportButtons
          slug="projects"
          companyId={crud.company}
          reportApi={projectReportApi}
          filters={{
            location: crud.filterValues?.location || undefined,
            project_type: crud.filterValues?.project_type || undefined,
            manager: crud.filterValues?.manager || undefined,
            search: crud.searchText || undefined,
          }}
          canExport={crud.can?.export}
          disabled={!crud.company}
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Projects.',
      }}
    />
  );
}

export default function ProjectPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Projects"
          message="Loading projects..."
        />
      }
    >
      <ProjectContent />
    </Suspense>
  );
}
