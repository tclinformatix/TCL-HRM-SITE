'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ModuleActionModals,
  SmartTableSection,
  applyServerErrors,
  showToast,
  useModal,
  useRecordActions,
} from '@/core';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import { batchApi } from '../utils/batchApi';
import { useBatchTableConfig } from '../hooks/useBatchTableConfig';
import CreateBatchModal from '../modals/CreateBatchModal';

/**
 * Embedded Batch Manager — reused by Item Detail's `ItemBatchesTab`.
 */
const BatchManager = ({
  companyId,
  itemId = null,
  can = {},
  hideItemColumn = false,
  isActive = true,
  renderSearchActions = null,
}) => {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const createModal = useModal();
  const editModal = useModal();

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchText]);

  const queryKey = useMemo(
    () => ['item-batches', companyId, itemId, debouncedSearch, page, pageSize],
    [companyId, itemId, debouncedSearch, page, pageSize]
  );

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () =>
      batchApi.get({
        company_id: companyId,
        item_id: itemId || undefined,
        search: debouncedSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(isActive && companyId),
  });

  const batches = useMemo(
    () => (Array.isArray(data) ? data : data?.results || []),
    [data]
  );

  const pagination = useMemo(() => {
    if (!data || Array.isArray(data)) return EMPTY_PAGINATION;
    return {
      currentPage: data.current_page ?? page,
      totalPage: data.total_pages ?? 1,
      previousPage: data.previous ?? null,
      nextPage: data.next ?? null,
      totalRecords: data.count ?? batches.length,
    };
  }, [data, page, batches.length]);

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['item-batches', companyId, itemId] }),
    [companyId, itemId, queryClient]
  );

  const recordActions = useRecordActions({
    modelName: 'Batch',
    basePath: '/inventory-management/batch',
    selectedCompany: companyId,
    deleteApiFn: batchApi.delete,
    historyApiFn: batchApi.getHistory,
    modelHistoryApiFn: batchApi.getModelHistory,
    recordLabel: (row) => row?.batch_number || `Batch #${row?.id ?? ''}`,
    onDeleteSuccess: invalidate,
  });

  const { columns } = useBatchTableConfig({ hideItemColumn });

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        onClick: (row) => {
          setSelectedBatch(row);
          editModal.show();
        },
      },
      { key: 'delete', onClick: recordActions.deleteConfirmModal.show },
      { key: 'history', onClick: recordActions.recordHistoryModal.show },
    ],
    [editModal, recordActions]
  );

  const handleCreateBatch = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        await batchApi.create(payload);
        showToast('Batch record created successfully.', 'success');
        createModal.hide();
        await invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to create batch record.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [createModal, invalidate]
  );

  const handleUpdateBatch = useCallback(
    async (payload, form) => {
      if (!selectedBatch?.id) return;
      setSubmitting(true);
      try {
        await batchApi.update(selectedBatch.id, payload);
        showToast('Batch record updated successfully.', 'success');
        editModal.hide();
        setSelectedBatch(null);
        await invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to update batch record.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [selectedBatch, editModal, invalidate]
  );

  return (
    <>
      <SmartTableSection
        data={batches}
        columns={columns}
        actions={actions}
        can={can}
        searchPlaceholder="Search by batch number, item name, or SKU…"
        pagination={pagination}
        tableLoading={isLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onPageChange={setPage}
        company={companyId}
        emptyText="No Batch Records Found."
        selectCompanyText="Select A Company To Load Batch Records."
        searchActions={renderSearchActions?.({
          createModal,
          modelHistoryModal: recordActions.modelHistoryModal,
        })}
        label="Batch List"
      />

      <CreateBatchModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        fixedItemId={itemId}
        onSubmit={handleCreateBatch}
        submitting={submitting}
      />

      <CreateBatchModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setSelectedBatch(null);
        }}
        record={selectedBatch}
        companyId={companyId}
        fixedItemId={itemId}
        onSubmit={handleUpdateBatch}
        submitting={submitting}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default BatchManager;
