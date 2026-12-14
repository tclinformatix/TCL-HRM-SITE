'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { useProjectReportExport } from '../utils/useProjectReportExport';
import { projectApi, projectBulkApi } from './utils/projectApi';
import { PROJECT_CONFIG } from './config/module.config';
import { useProjectTableConfig } from './hooks/useProjectTableConfig';
import ProjectModal from './modals/ProjectModal';

export default function ProjectPage() {
  const router = useRouter();
  const crud = useCrudList(PROJECT_CONFIG, projectApi);

  const handleWorksClick = useCallback(
    (row) => {
      const compId = row?.company?.id || row?.company || crud.company;
      router.push(
        `/project-management/project-works?company=${encodeURIComponent(compId || '')}&project_code=${encodeURIComponent(row?.project_code || '')}`
      );
    },
    [crud.company, router]
  );

  const { columns, actions } = useProjectTableConfig({ onWorksClick: handleWorksClick });

  const bulkUpload = useMemo(
    () => ({
      api: projectBulkApi,
      title: 'Bulk Upload Projects',
      historyTitle: 'Project Bulk Upload History',
    }),
    []
  );

  const reportExport = useProjectReportExport({
    slug: 'projects',
    companyId: crud.company,
    filters: {
      location: crud.filterValues?.location || undefined,
      project_type: crud.filterValues?.project_type || undefined,
      manager: crud.filterValues?.manager || undefined,
      search: crud.searchText || undefined,
    },
    canExport: crud.can?.export,
  });

  return (
    <CrudListPage
      config={PROJECT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={ProjectModal}
      EditModal={ProjectModal}
      createLabel="Create Project"
      bulkUpload={bulkUpload}
      reportExport={reportExport}
      titleIcon="solar:buildings-2-broken"
      tableTitle="Projects"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Projects.',
      }}
    />
  );
}