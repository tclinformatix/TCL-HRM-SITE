'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnalyticsButton, CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../utils/projectReportApi';
import { workTypeApi, workTypeBulkApi } from './utils/workTypeApi';
import { WORK_TYPE_CONFIG } from './config/module.config';
import { useWorkTypeTableConfig } from './hooks/useWorkTypeTableConfig';
import WorkTypeStatsStrip from './components/WorkTypeStatsStrip';
import WorkTypeModal from './modals/WorkTypeModal';

function WorkTypeContent() {
  const router = useRouter();
  const [showStats, setShowStats] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  const crud = useCrudList(WORK_TYPE_CONFIG, workTypeApi, {
    onDeleteSuccess: () => {
      crud.refetch?.();
      setStatsRefreshKey((prev) => prev + 1);
    },
  });

  const handleBreakdownsClick = useCallback(
    (row) => {
      const projectCode = row?.project?.project_code || '';
      const params = new URLSearchParams();
      if (crud.company) params.set('company', crud.company);
      if (projectCode) params.set('project_code', projectCode);
      if (row?.id) params.set('work_type_id', String(row.id));
      router.push(`/project-management/work-breakdown?${params.toString()}`);
    },
    [crud.company, router]
  );

  const { columns } = useWorkTypeTableConfig({ onBreakdownsClick: handleBreakdownsClick });

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  const bulkUpload = useMemo(
    () => ({
      api: workTypeBulkApi,
      title: 'Bulk Upload Work Types',
      historyTitle: 'Work Type Bulk Upload History',
    }),
    []
  );

  const projectCode = crud.filterValues?.project_code || '';

  return (
    <CrudListPage
      config={WORK_TYPE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={WorkTypeModal}
      createLabel="Create Work Type"
      bulkUpload={bulkUpload}
      titleIcon="solar:layers-broken"
      tableTitle="Work Types"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((prev) => !prev)} />
      }
      extraActions={
        <ExportButtons
          slug="work-types"
          companyId={crud.company}
          reportApi={projectReportApi}
          filters={{
            project_code: projectCode || undefined,
            search: crud.searchText || undefined,
          }}
          canExport={crud.can?.export}
          disabled={!crud.company}
        />
      }
      beforeTable={
        crud.company ? (
          <WorkTypeStatsStrip
            companyId={crud.company}
            projectCode={projectCode}
            isOpen={showStats}
            onClose={() => setShowStats(false)}
            refreshTrigger={statsRefreshKey}
          />
        ) : null
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Work Types.',
      }}
    />
  );
}

export default function WorkTypePage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Work Types"
          message="Loading work types..."
        />
      }
    >
      <WorkTypeContent />
    </Suspense>
  );
}
