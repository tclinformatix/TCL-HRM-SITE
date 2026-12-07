'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  CrudListPage,
  useCrudList,
  useModal,
  showToast,
  applyServerErrors,
} from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../utils/projectReportApi';
import { BOQ_ITEMS_CONFIG } from './config/module.config';
import {
  boqLineItemApi,
  boqBudgetingApi,
  boqLineItemBulkApi,
} from './utils/boqItemApi';
import { useBoqItemTableConfig } from './hooks/useBoqItemTableConfig';
import BoqItemModal from './modals/BoqItemModal';

export default function BoqItemsAllPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const crud = useCrudList(BOQ_ITEMS_CONFIG, boqLineItemApi);

  const editModal = useModal();
  const [editingRecord, setEditingRecord] = useState(null);
  const [itemLoading, setItemLoading] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [exportingRowId, setExportingRowId] = useState(null);
  const [creatingBudgetRowId, setCreatingBudgetRowId] = useState(null);

  const handleHeaderClick = useCallback(
    (headerPk) => {
      if (!headerPk) return;
      router.push(
        `/project-management/boq-management/boq-items/${headerPk}?company_id=${crud.company}`
      );
    },
    [crud.company, router]
  );

  const { columns } = useBoqItemTableConfig({ onHeaderClick: handleHeaderClick });

  const handleAutoCreateBudget = useCallback(
    async (row) => {
      if (creatingBudgetRowId) return;
      setCreatingBudgetRowId(row.id);
      try {
        const created = await boqBudgetingApi.create({
          boq_header_line: String(row.id),
          title: row.item_name || row.code || '',
          vat: 0,
        });
        showToast('Budgeting header created successfully.', 'success');
        router.push(
          `/project-management/budget-management/budget-items/${created.id}?company_id=${crud.company}&from=boq-items`
        );
      } catch (err) {
        showToast(err?.message || 'Failed to create budgeting header.', 'danger');
      } finally {
        setCreatingBudgetRowId(null);
      }
    },
    [creatingBudgetRowId, crud.company, router]
  );

  const handleExportPdf = useCallback(
    async (row) => {
      if (exportingRowId) return;
      setExportingRowId(row.id);
      try {
        const blob = await boqLineItemApi.exportPdf(row.id);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `BOQ_Item_Statement_${row.code || row.id}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } catch (err) {
        showToast(err?.message || 'Failed to export PDF.', 'danger');
      } finally {
        setExportingRowId(null);
      }
    },
    [exportingRowId]
  );

  const handleOpenEdit = useCallback(
    async (row) => {
      setItemLoading(true);
      try {
        const full = await boqLineItemApi.getById(row.id);
        setEditingRecord(full);
        editModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load item details.', 'danger');
      } finally {
        setItemLoading(false);
      }
    },
    [editModal]
  );

  const handleSaveEdit = useCallback(
    async (payload, form) => {
      if (!editingRecord?.id) return;
      setEditSubmitting(true);
      try {
        await boqLineItemApi.update(editingRecord.id, payload);
        showToast('BOQ item updated successfully.', 'success');
        editModal.hide();
        setEditingRecord(null);
        queryClient.invalidateQueries({ queryKey: [BOQ_ITEMS_CONFIG.queryKey] });
        crud.refetch();
      } catch (err) {
        if (!applyServerErrors(err, form?.setError)) {
          showToast(err?.message || 'Failed to update BOQ item.', 'danger');
        }
      } finally {
        setEditSubmitting(false);
      }
    },
    [editingRecord, editModal, queryClient, crud]
  );

  const handleRowClick = useCallback(
    (row) => {
      if (row.boq_budgeting_header_pk) {
        router.push(
          `/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${crud.company}&from=boq-items`
        );
      } else {
        handleAutoCreateBudget(row);
      }
    },
    [crud.company, router, handleAutoCreateBudget]
  );

  const actions = useMemo(
    () => [
      {
        key: 'export-pdf',
        label: 'Export PDF',
        icon: 'solar:download-minimalistic-broken',
        variant: 'soft-info',
        permission: 'export',
        onClick: handleExportPdf,
        disabled: () => exportingRowId !== null,
        loading: (row) => exportingRowId === row.id,
      },
      {
        key: 'edit',
        onClick: handleOpenEdit,
      },
      {
        key: 'budgeting',
        label: 'Budget Management',
        icon: 'solar:dollar-minimalistic-broken',
        variant: 'soft-info',
        visible: true,
        visibleWhen: (row) => Boolean(row.boq_budgeting_header_pk),
        onClick: (row) =>
          router.push(
            `/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${crud.company}&from=boq-items`
          ),
      },
      {
        key: 'create-budgeting',
        label: 'Create Budget',
        icon: 'solar:add-circle-broken',
        variant: 'soft-success',
        visible: true,
        visibleWhen: (row) => !row.boq_budgeting_header_pk,
        onClick: handleAutoCreateBudget,
        loading: (row) => creatingBudgetRowId === row.id,
      },
      'history',
      'delete',
    ],
    [
      handleExportPdf,
      exportingRowId,
      handleOpenEdit,
      router,
      crud.company,
      handleAutoCreateBudget,
      creatingBudgetRowId,
    ]
  );

  const exportFilters = {
    project_code: crud.filterValues?.project_code || undefined,
    boq_header_code: crud.filterValues?.boq_header_code || undefined,
    work_type_id: crud.filterValues?.work_type_id || undefined,
    work_breakdown_id: crud.filterValues?.work_breakdown_id || undefined,
  };

  return (
    <>
      <CrudListPage
        config={BOQ_ITEMS_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        CreateModal={BoqItemModal}
        createLabel="Add BOQ Item"
        onRowClick={handleRowClick}
        tableProps={{ tableLoading: crud.tableLoading || itemLoading }}
        bulkUpload={{
          api: boqLineItemBulkApi,
          title: 'Bulk Upload BOQ Items',
          historyTitle: 'BOQ Item Bulk Upload History',
        }}
        extraActions={
          <ExportButtons
            slug="boq-items"
            companyId={crud.company}
            reportApi={projectReportApi}
            filters={exportFilters}
            canExport={crud.can?.export}
            disabled={!crud.company}
          />
        }
      />

      <BoqItemModal
        show={editModal.open}
        mode="edit"
        record={editingRecord}
        company={crud.company}
        onHide={() => {
          editModal.hide();
          setEditingRecord(null);
        }}
        onSubmit={handleSaveEdit}
        submitting={editSubmitting}
      />
    </>
  );
}
