'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CrudListPage, useCrudList, showToast, applyServerErrors } from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../utils/projectReportApi';
import { BUDGET_MANAGEMENT_CONFIG } from './config/module.config';
import { budgetApi } from './utils/budgetApi';
import { useBudgetTableConfig } from './hooks/useBudgetTableConfig';
import BudgetingModal from './modals/BudgetingModal';

const isDeletedRow = (row) =>
  String(row?.status ?? row?.status_display ?? '').toLowerCase() === 'deleted';

export default function BudgetManagementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const crud = useCrudList(BUDGET_MANAGEMENT_CONFIG, budgetApi);
  const { columns } = useBudgetTableConfig();

  const buildDetailUrl = useCallback(
    (row) => {
      if (!row?.id) return null;
      const companyQuery = crud.company ? `?company_id=${crud.company}` : '';
      return `/project-management/budget-management/budget-items/${row.id}${companyQuery}`;
    },
    [crud.company]
  );

  const handleOpenDetail = useCallback(
    (row) => {
      const url = buildDetailUrl(row);
      if (url) router.push(url);
    },
    [buildDetailUrl, router]
  );

  const handleCreateSubmit = useCallback(
    async (payload, { createModal, setSubmitting, form }) => {
      setSubmitting(true);
      try {
        const created = await budgetApi.create(payload);
        showToast('Budgeting header created successfully.', 'success');
        createModal.hide();
        queryClient.invalidateQueries({ queryKey: [BUDGET_MANAGEMENT_CONFIG.queryKey] });
        const newId = created?.id ?? created?.data?.id ?? created?.pk;
        if (newId) {
          const companyQuery = crud.company ? `?company_id=${crud.company}` : '';
          router.push(`/project-management/budget-management/budget-items/${newId}${companyQuery}`);
        } else {
          crud.refetch();
        }
      } catch (err) {
        if (!applyServerErrors(err, form?.setError)) {
          showToast(err?.message || 'Failed to create budgeting header.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [crud, queryClient, router]
  );

  const actions = useMemo(
    () => [
      { key: 'view', onClick: handleOpenDetail },
      'edit',
      'history',
      {
        key: 'delete',
        visibleWhen: (row) => !isDeletedRow(row),
      },
    ],
    [handleOpenDetail]
  );

  const exportFilters = {
    project_code: crud.filterValues?.project_code || undefined,
    status: crud.filterValues?.status || undefined,
  };

  return (
    <CrudListPage
      config={BUDGET_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={BudgetingModal}
      EditModal={BudgetingModal}
      createLabel="Create Budgeting Header"
      onRowClick={handleOpenDetail}
      onCreateSubmit={handleCreateSubmit}
      tableProps={{ getRowUrl: buildDetailUrl }}
      extraActions={
        <ExportButtons
          slug="budget-headers"
          companyId={crud.company}
          reportApi={projectReportApi}
          filters={exportFilters}
          canExport={crud.can?.export}
          disabled={!crud.company}
        />
      }
    />
  );
}
