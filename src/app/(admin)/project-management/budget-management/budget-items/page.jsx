'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CrudListPage,
  formatNumber,
  handleFormError,
  showToast,
  useCrudList,
  useModal,
  useUrlFilter,
} from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../utils/projectReportApi';
import {
  budgetApi,
  budgetLineApi,
  boqBudgetingLineBulkApi,
  parseGroupedBudgetLines,
  isBudgetLineEditBlocked,
} from '../utils/budgetApi';
import { BUDGET_ITEMS_CONFIG } from './config/module.config';
import BudgetItemsTable from './[budgetHeaderId]/components/BudgetItemsTable';
import BudgetItemAllModal from './components/BudgetItemAllModal';
import BudgetGrandTotalCard from './components/BudgetGrandTotalCard';
import BudgetBulkUploadSettings from './components/BudgetBulkUploadSettings';

const formatQuantity = (value) =>
  formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const formatCost = (value) =>
  formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export default function BudgetItemsAllPage() {
  const queryClient = useQueryClient();
  const patchUrl = useUrlFilter();
  const crud = useCrudList(BUDGET_ITEMS_CONFIG, budgetLineApi);

  const selectedProjectCode = crud.filterValues?.project_code || '';
  const selectedBoqHeaderPk = crud.filterValues?.boq_header_pk || '';
  const selectedBoqItemPk = crud.filterValues?.boq_header_line_item_pk || '';
  const selectedBudgetHeaderId = crud.filterValues?.boq_budgeting_header_id || '';
  const selectedVersionId = crud.filterValues?.version_id || '';

  // Static item-type label map (`?static=true` -> `boq_item_types`)
  const { data: staticUtils } = useQuery({
    queryKey: [BUDGET_ITEMS_CONFIG.queryKey, 'static-utils'],
    queryFn: () => budgetLineApi.getUtils({ static: 'true' }),
    staleTime: 5 * 60 * 1000,
  });
  const itemTypes = staticUtils?.boq_item_types || {};

  // Selected budget header metadata (drives Bulk Upload mode & edit-mode version_id)
  const { data: budgetHeaderData, refetch: refetchBudgetHeader } = useQuery({
    queryKey: ['budget-headers', 'detail', selectedBudgetHeaderId],
    queryFn: () => budgetApi.getById(selectedBudgetHeaderId),
    enabled: Boolean(selectedBudgetHeaderId),
    staleTime: 30 * 1000,
  });

  // Bulk upload mode derived from selected budget header status
  const [bulkMode, setBulkMode] = useState('');
  useEffect(() => {
    const status = String(budgetHeaderData?.status_display || '').toLowerCase();
    if (status === 'draft') setBulkMode('update');
    else if (status === 'approved') setBulkMode('revision');
    else setBulkMode('');
  }, [budgetHeaderData]);

  // Clear version_id whenever boq_budgeting_header_id changes
  const handleFilterChange = useCallback(
    (key, value) => {
      if (key === 'boq_budgeting_header_id') {
        patchUrl({
          boq_budgeting_header_id: value || undefined,
          version_id: undefined,
          page: '1',
        });
        return;
      }
      crud.handleFilterChange(key, value);
    },
    [crud, patchUrl]
  );

  const crudWithFilterOverride = useMemo(
    () => ({
      ...crud,
      filterProps: {
        ...crud.filterProps,
        onFilterChange: handleFilterChange,
      },
    }),
    [crud, handleFilterChange]
  );

  // Parse grouped response from crud.rawData
  const { sections, grandTotal, pageTotal, pagination } = useMemo(
    () => parseGroupedBudgetLines(crud.rawData),
    [crud.rawData]
  );

  // Create / Edit modal state
  const itemModal = useModal();
  const [selected, setSelected] = useState(null);
  const [modalMode, setModalMode] = useState('create');
  const [submitting, setSubmitting] = useState(false);
  const [loadingItemId, setLoadingItemId] = useState(null);
  const [canUpdateCheck, setCanUpdateCheck] = useState(null);
  const itemLoading = loadingItemId !== null;

  const openCreateModal = useCallback(() => {
    setSelected(null);
    setModalMode('create');
    setCanUpdateCheck(null);
    itemModal.show();
  }, [itemModal]);

  const openEditModal = useCallback(
    async (row) => {
      setLoadingItemId(row.id);
      try {
        const check = await budgetLineApi.canUpdate(row.id);
        setCanUpdateCheck(check);
        if (!isBudgetLineEditBlocked(check)) {
          const full = await budgetLineApi.getById(row.id);
          setSelected(full);
        } else {
          setSelected(row);
        }
        setModalMode('edit');
        itemModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load item details.', 'danger');
      } finally {
        setLoadingItemId(null);
      }
    },
    [itemModal]
  );

  const closeItemModal = useCallback(() => {
    itemModal.hide();
    setSelected(null);
    setCanUpdateCheck(null);
  }, [itemModal]);

  const handleSave = useCallback(
    async (payload, context = {}) => {
      setSubmitting(true);
      try {
        if (modalMode === 'create') {
          const { budgetHeaderPk, versionPk } = context;
          if (!budgetHeaderPk) {
            showToast('Please select a Budget Header before saving.', 'warning');
            return;
          }
          await budgetLineApi.create({
            boq_budgeting_header: String(budgetHeaderPk),
            consumption: 0,
            ...(versionPk ? { version_id: String(versionPk) } : {}),
            ...payload,
          });
          showToast('Budget item created successfully.', 'success');
        } else {
          const versionPayload = budgetHeaderData?.boq_budget_latest_version_pk
            ? { version_id: String(budgetHeaderData.boq_budget_latest_version_pk) }
            : {};
          await budgetLineApi.update(selected.id, { ...versionPayload, ...payload });
          showToast('Budget item updated successfully.', 'success');
        }
        closeItemModal();
        queryClient.invalidateQueries({ queryKey: [BUDGET_ITEMS_CONFIG.queryKey] });
        crud.refetch();
      } catch (err) {
        handleFormError(err, context.form, 'Failed to save budget item.');
      } finally {
        setSubmitting(false);
      }
    },
    [modalMode, selected, budgetHeaderData, closeItemModal, queryClient, crud]
  );

  const tableActions = useMemo(
    () =>
      [
        {
          key: 'edit',
          label: 'Edit',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          visible: Boolean(crud.can?.update),
          onClick: openEditModal,
          disabled: itemLoading,
          loading: (r) => loadingItemId === r.id,
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-minimalistic-broken',
          variant: 'soft-danger',
          visible: Boolean(crud.can?.delete),
          onClick: crud.onDelete,
        },
        {
          key: 'history',
          label: 'View History',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          visible: Boolean(crud.can?.auditView),
          onClick: crud.onRowHistory,
        },
      ].filter((a) => a.visible),
    [crud.can, openEditModal, itemLoading, loadingItemId, crud.onDelete, crud.onRowHistory]
  );

  const exportFilters = {
    project_code: selectedProjectCode || undefined,
    boq_header_pk: selectedBoqHeaderPk || undefined,
    boq_header_line_item_pk: selectedBoqItemPk || undefined,
    boq_budgeting_header_id: selectedBudgetHeaderId || undefined,
    version_id: selectedVersionId || undefined,
    search: crud.searchText || undefined,
  };

  return (
    <CrudListPage
      config={BUDGET_ITEMS_CONFIG}
      crud={crudWithFilterOverride}
      viewMode="grouped"
      tableTitle="Budget Items"
      titleIcon="solar:clipboard-list-broken"
      createLabel="Add Budget Item"
      onCreateClick={openCreateModal}
      beforeTable={<BudgetGrandTotalCard grandTotal={grandTotal} loading={crud.tableLoading} />}
      extraActions={
        <ExportButtons
          slug="budget-items"
          companyId={crud.company}
          reportApi={projectReportApi}
          filters={exportFilters}
          canExport={crud.can?.export}
          disabled={!crud.company}
        />
      }
      bulkUpload={{
        api: boqBudgetingLineBulkApi,
        title: 'Bulk Upload Budget Items',
        historyTitle: 'Budget Item Bulk Upload History',
        disabled: !crud.company || !selectedBudgetHeaderId,
        templateParams: { budget_header_id: selectedBudgetHeaderId, mode: bulkMode },
        settings: (
          <BudgetBulkUploadSettings
            headerStatus={budgetHeaderData?.status_display}
            mode={bulkMode}
            onModeChange={setBulkMode}
          />
        ),
        onCompleted: () => {
          refetchBudgetHeader();
          queryClient.invalidateQueries({ queryKey: [BUDGET_ITEMS_CONFIG.queryKey] });
        },
      }}
      groupedProps={{
        sections,
        labelMap: itemTypes,
        pagination,
        searchPlaceholder: BUDGET_ITEMS_CONFIG.search.placeholder,
        selectCompanyText: BUDGET_ITEMS_CONFIG.selectCompanyText,
        renderSectionTable: (_typeKey, typeData) => (
          <BudgetItemsTable
            categories={typeData.categories}
            typeTotalCost={typeData.total_cost}
            typeTotalQuantity={typeData.total_quantity}
            actions={tableActions}
          />
        ),
        pageTotalComponent: pageTotal ? (
          <div
            className="border-top px-3 py-3 d-flex justify-content-end align-items-center gap-4 bg-light"
            style={{ fontSize: '0.8rem', letterSpacing: '0.06em' }}
          >
            <small className="text-uppercase text-muted fw-semibold">
              Page {pagination.currentPage} Total
            </small>
            <span className="text-muted">
              Quantity:{' '}
              <strong className="text-dark">
                {formatQuantity(pageTotal.total_quantity)}
              </strong>
            </span>
            <span className="text-muted">
              Cost:{' '}
              <strong className="text-primary">{formatCost(pageTotal.total_cost)}</strong>
            </span>
          </div>
        ) : null,
      }}
    >
      <BudgetItemAllModal
        show={itemModal.open}
        mode={modalMode}
        record={selected}
        canUpdateCheck={canUpdateCheck}
        onHide={closeItemModal}
        onSave={handleSave}
        submitting={submitting}
        companyId={crud.company}
        initialProjectCode={selectedProjectCode}
        initialBoqHeaderPk={selectedBoqHeaderPk}
        initialBoqItemPk={selectedBoqItemPk}
        initialBudgetHeaderPk={selectedBudgetHeaderId}
        initialVersionPk={selectedVersionId}
      />
    </CrudListPage>
  );
}
