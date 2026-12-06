'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AnalyticsButton,
  AppButton,
  CrudListPage,
  FEATURE_KEYS,
  IconifyIcon,
  makeSelectionColumn,
  showToast,
  useCrudList,
  useFeaturePermissions,
  useModal,
  useRowSelection,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import { itemApi, itemBulkApi } from './utils/itemApi';
import { ITEM_CONFIG } from './config/module.config';
import { useItemTableConfig } from './hooks/useItemTableConfig';
import CreateItemModal from './modals/CreateItemModal';
import CloneItemModal from './modals/CloneItemModal';
import ItemSummarySection from './components/ItemSummarySection';

function ItemListContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const crud = useCrudList(ITEM_CONFIG, itemApi);
  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);

  const [showSummary, setShowSummary] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [cloneTarget, setCloneTarget] = useState(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const cloneModal = useModal();
  const bulkActivateConfirm = useModal();
  const bulkDeactivateConfirm = useModal();

  const selection = useRowSelection({
    rows: crud.dataList || [],
    getId: (row) => row.id,
  });

  const handleToggleSelectionMode = useCallback(() => {
    setIsSelectionMode((prev) => !prev);
    selection.clear();
  }, [selection]);

  const selectionColumn = useMemo(
    () => (isSelectionMode ? makeSelectionColumn(selection) : null),
    [isSelectionMode, selection]
  );

  const { columns } = useItemTableConfig({
    company: crud.company,
    selectionColumn,
  });

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'clone',
        onClick: (row) => {
          setCloneTarget(row);
          cloneModal.show();
        },
      },
      { key: 'delete', visibleWhen: (record) => record?.is_active !== false },
      { key: 'history' },
    ],
    [cloneModal]
  );

  const invalidateItems = useCallback(
    () => queryClient.invalidateQueries({ queryKey: [ITEM_CONFIG.queryKey] }),
    [queryClient]
  );

  const handleCloneSubmit = useCallback(
    async (payload) => {
      if (!cloneTarget?.id) return;
      setActionSubmitting(true);
      try {
        const res = await itemApi.clone(cloneTarget.id, payload);
        showToast('Item cloned successfully.', 'success');
        cloneModal.hide();
        setCloneTarget(null);
        await invalidateItems();
        const clonedId = res?.data?.id ?? res?.id;
        if (clonedId) {
          router.push(
            `/inventory-management/item/${clonedId}?company=${encodeURIComponent(crud.company || '')}`
          );
        }
      } catch (err) {
        showToast(err?.message || 'Failed to clone item.', 'danger');
      } finally {
        setActionSubmitting(false);
      }
    },
    [cloneTarget, cloneModal, invalidateItems, router, crud.company]
  );

  const handleBulkActivate = useCallback(async () => {
    if (selection.selectedIds.length === 0) return;
    setActionSubmitting(true);
    try {
      await itemApi.bulkActivate(selection.selectedIds);
      showToast(`${selection.selectedIds.length} item(s) activated.`, 'success');
      bulkActivateConfirm.hide();
      selection.clear();
      setIsSelectionMode(false);
      await invalidateItems();
    } catch (err) {
      showToast(err?.message || 'Failed to activate selected items.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  }, [selection, bulkActivateConfirm, invalidateItems]);

  const handleBulkDeactivate = useCallback(async () => {
    if (selection.selectedIds.length === 0) return;
    setActionSubmitting(true);
    try {
      await itemApi.bulkDeactivate(selection.selectedIds);
      showToast(`${selection.selectedIds.length} item(s) deactivated.`, 'success');
      bulkDeactivateConfirm.hide();
      selection.clear();
      setIsSelectionMode(false);
      await invalidateItems();
    } catch (err) {
      showToast(err?.message || 'Failed to deactivate selected items.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  }, [selection, bulkDeactivateConfirm, invalidateItems]);

  const bulkUpload = useMemo(
    () => ({
      api: itemBulkApi,
      title: 'Bulk Upload Items',
      historyTitle: 'Item Bulk Upload History',
    }),
    []
  );

  const exportFilters = useMemo(
    () => (crud.activeFilters?.category_id ? { category_id: crud.activeFilters.category_id } : {}),
    [crud.activeFilters]
  );

  const canBulkToggle = Boolean(crud.can?.update);

  return (
    <>
      <CrudListPage
        config={ITEM_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        CreateModal={CreateItemModal}
        createModalProps={{ initialFilters: crud.activeFilters }}
        createLabel="Create Item"
        bulkUpload={bulkUpload}
        titleIcon="solar:box-broken"
        tableTitle="Items"
        preActions={
          <div className="d-inline-flex align-items-center gap-2">
            <AnalyticsButton
              show={showSummary}
              onClick={() => setShowSummary((prev) => !prev)}
            />
            {canBulkToggle && (
              <AppButton
                variant={isSelectionMode ? 'soft-secondary' : 'outline-secondary'}
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={handleToggleSelectionMode}
                disabled={!crud.company}
              >
                <IconifyIcon
                  icon={
                    isSelectionMode
                      ? 'solar:close-circle-broken'
                      : 'solar:check-square-broken'
                  }
                  className="fs-15"
                />
                {isSelectionMode ? 'Cancel Select' : 'Select'}
              </AppButton>
            )}
          </div>
        }
        extraActions={
          <div className="d-inline-flex align-items-center gap-2">
            {isSelectionMode && selection.count > 0 && canBulkToggle && (
              <>
                <AppButton
                  variant="soft-success"
                  size="sm"
                  onClick={bulkActivateConfirm.show}
                  className="d-inline-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:check-circle-broken" className="fs-15" />
                  Activate ({selection.count})
                </AppButton>
                <AppButton
                  variant="soft-danger"
                  size="sm"
                  onClick={bulkDeactivateConfirm.show}
                  className="d-inline-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:close-circle-broken" className="fs-15" />
                  Deactivate ({selection.count})
                </AppButton>
              </>
            )}
            <ExportButtons
              slug="item-master"
              companyId={crud.company}
              filters={exportFilters}
              canExport={Boolean(reportsCan?.export)}
              disabled={!crud.company}
            />
          </div>
        }
        beforeTable={
          <ItemSummarySection
            companyId={crud.company}
            open={showSummary}
            onCategorySelect={(catId) =>
              crud.handleFilterChange?.('category_id', String(catId))
            }
          />
        }
        tableProps={{
          rowClassName: 'entity-list-row cursor-pointer',
          selectCompanyText: 'Select A Company To Load Items.',
        }}
      />

      <CloneItemModal
        show={cloneModal.open}
        onHide={() => {
          cloneModal.hide();
          setCloneTarget(null);
        }}
        item={cloneTarget}
        onSubmit={handleCloneSubmit}
        submitting={actionSubmitting}
      />

      <ActionConfirmModal
        show={bulkActivateConfirm.open}
        onHide={bulkActivateConfirm.hide}
        onConfirm={handleBulkActivate}
        actionName="Activate Items"
        variant="success"
        icon="solar:check-circle-broken"
        message={`Activate ${selection.count} selected item(s)?`}
        submitting={actionSubmitting}
      />

      <ActionConfirmModal
        show={bulkDeactivateConfirm.open}
        onHide={bulkDeactivateConfirm.hide}
        onConfirm={handleBulkDeactivate}
        actionName="Deactivate Items"
        variant="danger"
        icon="solar:close-circle-broken"
        message={`Deactivate ${selection.count} selected item(s)?`}
        submitting={actionSubmitting}
      />
    </>
  );
}

export default function ItemsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Items"
          message="Loading items…"
        />
      }
    >
      <ItemListContent />
    </Suspense>
  );
}
