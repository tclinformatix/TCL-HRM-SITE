'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  AppButton,
  DocumentTotalsCard,
  HistoryViewModal,
  IconifyIcon,
  ModelHistoryButton,
  RecordHistoryModal,
  SmartTableSection,
  ActionConfirmModal,
  BulkActionsDropdown,
  BulkUploadModal,
  BulkJobHistoryModal,
  downloadBlob,
  useModal,
  useFeaturePermissions,
  showToast,
  applyServerErrors,
  normalizePaginatedResponse,
  sumMoney,
} from '@/core';
import { useBulkJobFocus } from '@/hooks/useBulkJobFocus';
import { BOQ_ITEMS_CONFIG } from '../../config/module.config';
import {
  boqLineItemApi,
  boqBudgetingApi,
  boqLineItemBulkApi,
} from '../../utils/boqItemApi';
import { useBoqItemTableConfig } from '../../hooks/useBoqItemTableConfig';
import BoqItemModal from '../../modals/BoqItemModal';

export default function BoqItemsSection({
  boqHeaderId,
  boqHeaderCode,
  companyId,
  project,
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { can } = useFeaturePermissions(BOQ_ITEMS_CONFIG);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  const queryKey = useMemo(
    () => [
      BOQ_ITEMS_CONFIG.queryKey,
      'by-header',
      boqHeaderCode,
      page,
      pageSize,
      debouncedSearch,
    ],
    [boqHeaderCode, page, pageSize, debouncedSearch]
  );

  const { data: listData, isLoading: tableLoading } = useQuery({
    queryKey,
    queryFn: () =>
      boqLineItemApi.getByHeader({
        boqHeaderCode,
        page,
        pageSize,
        search: debouncedSearch,
      }),
    enabled: Boolean(boqHeaderCode),
    placeholderData: keepPreviousData,
    staleTime: 20 * 1000,
  });

  const normalized = normalizePaginatedResponse(listData, { page, pageSize });
  const items = normalized.results;
  const pagination = useMemo(
    () => ({
      currentPage: normalized.currentPage,
      totalPage: normalized.totalPages,
      previousPage: normalized.previous,
      nextPage: normalized.next,
      totalRecords: normalized.count,
    }),
    [normalized]
  );

  const invalidateItems = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [BOQ_ITEMS_CONFIG.queryKey] });
  }, [queryClient]);

  // Modals
  const itemModal = useModal();
  const deleteModal = useModal();
  const historyModal = useModal();
  const recordHistory = useModal();
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();
  // Nexora AI redirects here with `?bulk_job=<id>` after handing ERP an import
  const jobFocus = useBulkJobFocus();

  const [selected, setSelected] = useState(null);
  const [modalMode, setModalMode] = useState('create');
  const [submitting, setSubmitting] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(null);
  const [resetToken, setResetToken] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [itemLoading, setItemLoading] = useState(false);
  const [exportingRowId, setExportingRowId] = useState(null);
  const [creatingBudgetRowId, setCreatingBudgetRowId] = useState(null);

  const { columns } = useBoqItemTableConfig({ hideHeaderColumn: true });

  const handleExportPdf = useCallback(
    async (row) => {
      if (exportingRowId) return;
      setExportingRowId(row.id);
      try {
        const blob = await boqLineItemApi.exportPdf(row.id);
        downloadBlob(blob, `BOQ_Item_Statement_${row.code || row.id}.pdf`);
      } catch (err) {
        showToast(err?.message || 'Failed to export PDF.', 'danger');
      } finally {
        setExportingRowId(null);
      }
    },
    [exportingRowId]
  );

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
          `/project-management/budget-management/budget-items/${created.id}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`
        );
      } catch (err) {
        showToast(err?.message || 'Failed to create budgeting header.', 'danger');
      } finally {
        setCreatingBudgetRowId(null);
      }
    },
    [companyId, boqHeaderId, router, creatingBudgetRowId]
  );

  const openCreateModal = useCallback(() => {
    setSelected(null);
    setModalMode('create');
    setResetToken(0);
    itemModal.show();
  }, [itemModal]);

  const openEditModal = useCallback(
    async (row) => {
      setItemLoading(true);
      try {
        const full = await boqLineItemApi.getById(row.id);
        setSelected(full);
        setModalMode('edit');
        itemModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load item details.', 'danger');
      } finally {
        setItemLoading(false);
      }
    },
    [itemModal]
  );

  const closeItemModal = useCallback(() => {
    itemModal.hide();
    setSelected(null);
    setResetToken(0);
  }, [itemModal]);

  const handleSave = useCallback(
    async (payload, meta) => {
      const addNew = Boolean(meta?.addNew);
      const form = meta?.form || (meta?.setError ? meta : null);
      setSubmitting(true);
      setSubmittingAction(addNew ? 'saveAndNew' : 'save');
      try {
        if (modalMode === 'create') {
          await boqLineItemApi.create({ boq_header: Number(boqHeaderId), ...payload });
          showToast('BOQ item created successfully.', 'success');
        } else {
          await boqLineItemApi.update(selected.id, payload);
          showToast('BOQ item updated successfully.', 'success');
        }
        if (addNew) {
          setResetToken((t) => t + 1);
        } else {
          closeItemModal();
        }
        invalidateItems();
      } catch (err) {
        if (!applyServerErrors(err, form?.setError)) {
          showToast(err?.message || 'Failed to save BOQ item.', 'danger');
        }
      } finally {
        setSubmitting(false);
        setSubmittingAction(null);
      }
    },
    [modalMode, selected, boqHeaderId, closeItemModal, invalidateItems]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!selected?.id) return;
    setDeleting(true);
    try {
      await boqLineItemApi.delete(selected.id);
      showToast('BOQ item deleted successfully.', 'success');
      deleteModal.hide();
      setSelected(null);
      invalidateItems();
    } catch (err) {
      showToast(err?.message || 'Failed to delete BOQ item.', 'danger');
    } finally {
      setDeleting(false);
    }
  }, [selected, deleteModal, invalidateItems]);

  const handleRowClick = useCallback(
    (row) => {
      if (row.boq_budgeting_header_pk) {
        router.push(
          `/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`
        );
      } else {
        handleAutoCreateBudget(row);
      }
    },
    [companyId, boqHeaderId, router, handleAutoCreateBudget]
  );

  const actions = useMemo(
    () => [
      {
        key: 'export-pdf',
        label: 'Export PDF',
        icon: 'solar:download-minimalistic-broken',
        variant: 'soft-info',
        visible: Boolean(can?.export),
        onClick: handleExportPdf,
        disabled: () => exportingRowId !== null,
        loading: (row) => exportingRowId === row.id,
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: Boolean(can?.update),
        onClick: openEditModal,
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
            `/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`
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
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: Boolean(can?.auditView),
        onClick: (row) => {
          setSelected(row);
          recordHistory.show();
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: Boolean(can?.delete),
        onClick: (row) => {
          setSelected(row);
          deleteModal.show();
        },
      },
    ],
    [
      can,
      handleExportPdf,
      exportingRowId,
      openEditModal,
      router,
      companyId,
      boqHeaderId,
      handleAutoCreateBudget,
      creatingBudgetRowId,
      recordHistory,
      deleteModal,
    ]
  );

  const headerActions = useMemo(
    () => (
      <>
        <ModelHistoryButton show={Boolean(can?.auditViewModel)} onClick={historyModal.show} />

        <BulkActionsDropdown
          can={can}
          onUpload={bulkUploadModal.show}
          onHistory={bulkHistoryModal.show}
          disabled={!companyId}
        />

        {can?.create && (
          <AppButton
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            disabled={itemLoading}
          >
            <IconifyIcon icon="solar:add-circle-broken" /> Add BOQ Item
          </AppButton>
        )}
      </>
    ),
    [
      can,
      companyId,
      openCreateModal,
      itemLoading,
      bulkUploadModal.show,
      bulkHistoryModal.show,
      historyModal.show,
    ]
  );

  return (
    <>
      <SmartTableSection
        title="BOQ Items"
        titleIcon="solar:clipboard-list-broken"
        headerActions={headerActions}
        data={items}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={tableLoading || itemLoading}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onPageChange={setPage}
        searchPlaceholder="Search by Code, Item, Unit name and symbol..."
        searchText={searchText}
        onSearchChange={setSearchText}
        company={companyId}
        requireCompany={false}
        onRowClick={handleRowClick}
        emptyText="No BOQ items found. Add the first item."
      />

      {items.length > 0 && (
        <div className="mt-3">
          <DocumentTotalsCard
            compact
            decimals={2}
            subtotalLabel="Page BOQ Items Estimated Cost"
            totalLabel="Page Total Estimated Cost"
            totals={{
              subtotal: sumMoney(
                items,
                2,
                (item) => item?.estimated_cost ?? item?.total_amount ?? 0
              ),
              grandTotal: sumMoney(
                items,
                2,
                (item) => item?.estimated_cost ?? item?.total_amount ?? 0
              ),
            }}
          />
        </div>
      )}

      <BoqItemModal
        show={itemModal.open}
        mode={modalMode}
        record={selected}
        company={companyId}
        preselectedProjectCode={project?.project_code || ''}
        preselectedBoqHeaderPk={boqHeaderId}
        onHide={closeItemModal}
        onSubmit={handleSave}
        submitting={submitting}
        showSaveAndNew={modalMode === 'create'}
        resetToken={resetToken}
        submittingAction={submittingAction}
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide();
          setSelected(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete BOQ Item"
        message={`Are you sure you want to delete "${selected?.item_name || selected?.work_breakdown_name || 'this BOQ item'}"?`}
        confirmLabel="Delete"
        variant="danger"
        submitting={deleting}
      />

      <HistoryViewModal
        show={historyModal.open}
        fetchData={() => boqLineItemApi.getModelHistory()}
        onHide={historyModal.hide}
      />

      <RecordHistoryModal
        show={recordHistory.open}
        fetchData={() => boqLineItemApi.getHistory(selected?.id)}
        onHide={() => {
          recordHistory.hide();
          setSelected(null);
        }}
        modelName="BOQ Item"
      />

      <BulkUploadModal
        show={bulkUploadModal.open}
        onHide={bulkUploadModal.hide}
        api={boqLineItemBulkApi}
        company={companyId}
        title="Bulk Upload BOQ Items"
        templateParams={{ boq_header_id: boqHeaderId }}
        onCompleted={invalidateItems}
      />

      <BulkJobHistoryModal
        show={bulkHistoryModal.open || Boolean(jobFocus.jobId)}
        onHide={() => {
          bulkHistoryModal.hide();
          jobFocus.clear();
        }}
        focusJobId={jobFocus.jobId}
        api={boqLineItemBulkApi}
        company={companyId}
        onCompleted={invalidateItems}
        title="BOQ Item Bulk Upload History"
      />
    </>
  );
}
