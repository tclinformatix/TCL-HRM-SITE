'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CrudListPage, useCrudList, showToast, applyServerErrors } from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../utils/projectReportApi';
import { BOQ_MANAGEMENT_CONFIG } from './config/module.config';
import { boqApi, boqHeaderBulkApi } from './utils/boqApi';
import { useBoqTableConfig } from './hooks/useBoqTableConfig';
import BoqModal from './modals/BoqModal';

export default function BoqManagementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const crud = useCrudList(BOQ_MANAGEMENT_CONFIG, boqApi);
  const { columns } = useBoqTableConfig();

  const buildDetailUrl = useCallback(
    (row) => {
      if (!row?.id) return null;
      const companyQuery = crud.company ? `?company_id=${crud.company}` : '';
      return `/project-management/boq-management/boq-items/${row.id}${companyQuery}`;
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
        await boqApi.create(payload);
        showToast('BOQ Header created successfully.', 'success');
        createModal.hide();
        queryClient.invalidateQueries({ queryKey: [BOQ_MANAGEMENT_CONFIG.queryKey] });
        crud.refetch();
      } catch (err) {
        if (!applyServerErrors(err, form?.setError)) {
          showToast(err?.message || 'Failed to create BOQ Header.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [crud, queryClient]
  );

  const exportFilters = {
    project_code: crud.filterValues?.project_code || undefined,
    status: crud.filterValues?.status || undefined,
  };

  return (
    <CrudListPage
      config={BOQ_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={BoqModal}
      EditModal={BoqModal}
      createLabel="Create BOQ Header"
      onView={handleOpenDetail}
      onRowClick={handleOpenDetail}
      onCreateSubmit={handleCreateSubmit}
      tableProps={{ getRowUrl: buildDetailUrl }}
      bulkUpload={{
        api: boqHeaderBulkApi,
        title: 'Bulk Upload BOQ Headers',
        historyTitle: 'BOQ Header Bulk Upload History',
      }}
      extraActions={
        <ExportButtons
          slug="boq-headers"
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
