'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { useProjectReportExport } from '../utils/useProjectReportExport';
import { projectTypeApi, projectTypeBulkApi } from './utils/projectTypeApi';
import { PROJECT_TYPES_CONFIG } from './config/module.config';
import { PROJECT_TYPES_FORM_CONFIG } from './config/form.config';
import { useProjectTypeTableConfig } from './hooks/useProjectTypeTableConfig';

export default function ProjectTypesPage() {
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

  const { columns, actions } = useProjectTypeTableConfig({ onProjectsClick: handleProjectsClick });

  const bulkUpload = useMemo(
    () => ({
      api: projectTypeBulkApi,
      title: 'Bulk Upload Project Types',
      historyTitle: 'Project Type Bulk Upload History',
    }),
    []
  );

  const reportExport = useProjectReportExport({
    slug: 'project-types',
    companyId: crud.company,
    filters: { search: crud.searchText || undefined },
    canExport: crud.can?.export,
  });

  return (
    <CrudListPage
      config={PROJECT_TYPES_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      formConfig={PROJECT_TYPES_FORM_CONFIG}
      createLabel="Create Project Type"
      bulkUpload={bulkUpload}
      reportExport={reportExport}
      titleIcon="solar:folder-with-files-broken"
      tableTitle="Project Types"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Project Types.',
      }}
    />
  );
}