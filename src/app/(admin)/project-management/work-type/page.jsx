'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardBody, ProgressBar } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CrudListPage, useCrudList } from '@/core';
import { useProjectReportExport } from '../utils/useProjectReportExport';
import { workTypeApi, workTypeBulkApi } from './utils/workTypeApi';
import { WORK_TYPE_CONFIG } from './config/module.config';
import { WORK_TYPE_FORM_CONFIG } from './config/form.config';
import { useWorkTypeTableConfig } from './hooks/useWorkTypeTableConfig';

export default function WorkTypePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const crud = useCrudList(WORK_TYPE_CONFIG, workTypeApi, {
    onDeleteSuccess: () => {
      crud.refetch?.();
      queryClient.invalidateQueries({ queryKey: ['work-type-stats'] });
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

  const { columns, actions } = useWorkTypeTableConfig({
    onBreakdownsClick: handleBreakdownsClick,
  });

  const bulkUpload = useMemo(
    () => ({
      api: workTypeBulkApi,
      title: 'Bulk Upload Work Types',
      historyTitle: 'Work Type Bulk Upload History',
    }),
    []
  );

  const projectCode = crud.filterValues?.project_code || '';
  const totalRecords = crud.pagination?.totalRecords ?? 0;

  const { data: statsData, isFetching: statsLoading } = useQuery({
    queryKey: ['work-type-stats', crud.company, projectCode, totalRecords],
    queryFn: () =>
      workTypeApi.getStats({
        company_id: crud.company,
        project_code: projectCode || undefined,
      }),
    enabled: Boolean(crud.company),
    staleTime: 30 * 1000,
  });

  const total = statsData?.total_work_types ?? 0;
  const withBreakdowns = statsData?.with_breakdowns ?? 0;
  const withoutBreakdowns = statsData?.without_breakdowns ?? 0;
  const coveragePct = total > 0 ? Math.round((withBreakdowns / total) * 100) : 0;

  const statsStrip = crud.company
    ? {
        collapsible: true,
        label: 'Work Type Analytics',
        loading: statsLoading && !statsData,
        minWidth: 200,
        items: [
          {
            key: 'total_work_types',
            label: 'Total Work Types',
            value: total,
            icon: 'solar:layers-bold-duotone',
            variant: 'primary',
          },
          {
            key: 'with_breakdowns',
            label: 'With Breakdowns',
            value: withBreakdowns,
            icon: 'solar:folder-bold-duotone',
            variant: 'success',
          },
          {
            key: 'without_breakdowns',
            label: 'Without Breakdowns',
            value: withoutBreakdowns,
            icon: 'solar:folder-error-bold-duotone',
            variant: 'warning',
          },
        ],
        children:
          total > 0 ? (
            <Card className="mt-2 mb-0 border">
              <CardBody className="py-2 px-3">
                <div className="d-flex justify-content-between mb-1">
                  <small className="text-muted">Breakdown Coverage</small>
                  <small className="text-muted font-monospace">{coveragePct}%</small>
                </div>
                <ProgressBar now={coveragePct} variant="success" style={{ height: 5 }} />
              </CardBody>
            </Card>
          ) : null,
      }
    : null;

  const reportExport = useProjectReportExport({
    slug: 'work-types',
    companyId: crud.company,
    filters: {
      project_code: projectCode || undefined,
      search: crud.searchText || undefined,
    },
    canExport: crud.can?.export,
  });

  return (
    <CrudListPage
      config={WORK_TYPE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      formConfig={WORK_TYPE_FORM_CONFIG}
      statsStrip={statsStrip}
      createLabel="Create Work Type"
      bulkUpload={bulkUpload}
      reportExport={reportExport}
      titleIcon="solar:layers-broken"
      tableTitle="Work Types"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Work Types.',
      }}
    />
  );
}