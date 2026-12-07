'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  IconifyIcon,
  PaginationBar,
  TableSearch,
  TableView,
  applyServerErrors,
  guideAnchor,
  showToast,
  useModal,
} from '@/core';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { stockTransferApi } from '../utils/stockTransferApi';
import { useLineItemsTable } from '../hooks/useLineItemsTable';
import LineEditorModal from './LineEditorModal';

export function LineItemsTable({
  isDraft = false,
  canUpdate = false,
  companyId = '',
  sourceWarehouseId = '',
  destinationWarehouseId = '',
  requisitionId = '',
  transferId = '',
  onRefresh,
  canAuditView = false,
  canAuditViewModel = false,
}) {
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [submitting, setSubmitting] = useState(false);
  const [editingLine, setEditingLine] = useState(null);
  const [lineToDelete, setLineToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedLineForHistory, setSelectedLineForHistory] = useState(null);

  const lineModal = useModal();
  const deleteModal = useModal();
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const linesQueryKey = useMemo(
    () => ['stock-transfer-lines', transferId, pageSize, page, debouncedSearch],
    [transferId, pageSize, page, debouncedSearch]
  );

  const { data: linesResponse, isLoading } = useQuery({
    queryKey: linesQueryKey,
    queryFn: () => stockTransferApi.getLines(transferId, pageSize, page, debouncedSearch),
    enabled: Boolean(transferId),
    placeholderData: (prev) => prev,
  });

  const lines = linesResponse?.results || [];
  const totalCount = linesResponse?.count || 0;
  const totalPages = linesResponse?.total_pages || Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = linesResponse?.current_page || page;

  const pagination = useMemo(
    () => ({
      currentPage,
      totalPage: totalPages,
      previousPage: currentPage > 1 ? currentPage - 1 : null,
      nextPage: currentPage < totalPages ? currentPage + 1 : null,
      totalRecords: totalCount,
    }),
    [currentPage, totalPages, totalCount]
  );

  const invalidateLinesAndHeader = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['stock-transfer-lines', transferId] });
    await onRefresh?.();
  }, [queryClient, transferId, onRefresh]);

  const handleOpenAdd = () => {
    setEditingLine(null);
    lineModal.show();
  };

  const handleOpenEdit = (line) => {
    setEditingLine(line);
    lineModal.show();
  };

  const handleSaveLine = async (payload, form) => {
    setSubmitting(true);
    try {
      if (editingLine?.id) {
        await stockTransferApi.updateLine(transferId, editingLine.id, payload);
        showToast('Line item updated successfully.', 'success');
      } else {
        await stockTransferApi.addLine(transferId, payload);
        showToast('Line item added successfully.', 'success');
      }
      lineModal.hide();
      setEditingLine(null);
      await invalidateLinesAndHeader();
    } catch (err) {
      if (!applyServerErrors(err, form?.setError)) {
        showToast(err?.message || 'Failed to save line item.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!lineToDelete?.id) return;
    setDeleting(true);
    try {
      await stockTransferApi.deleteLine(transferId, lineToDelete.id);
      showToast('Line item removed successfully.', 'success');
      deleteModal.hide();
      setLineToDelete(null);
      await invalidateLinesAndHeader();
    } catch (err) {
      showToast(err?.message || 'Failed to delete line item.', 'danger');
    } finally {
      setDeleting(false);
    }
  };

  const { columns } = useLineItemsTable();

  const actions = useMemo(() => {
    const list = [];
    if (canUpdate && isDraft) {
      list.push(
        {
          key: 'edit',
          label: 'Edit',
          icon: 'solar:pen-broken',
          variant: 'soft-primary',
          onClick: handleOpenEdit,
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'soft-danger',
          onClick: (row) => {
            setLineToDelete(row);
            deleteModal.show();
          },
        }
      );
    }
    if (canAuditView) {
      list.push({
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: (row) => {
          setSelectedLineForHistory(row);
          lineHistoryModal.show();
        },
      });
    }
    return list;
  }, [canUpdate, isDraft, canAuditView]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Card className="border mb-3" {...guideAnchor('stock-transfer/detail.lines')}>
        <CardHeader className="py-2 bg-light border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:box-minimalistic-broken" className="text-primary fs-18" />
              <h6 className="mb-0 fs-13 fw-bold text-dark">Transfer Line Items</h6>
              <span className="badge bg-primary-subtle text-primary rounded-pill px-2 py-1 fs-10 fw-semibold align-middle">
                {totalCount} {totalCount === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
              <TableSearch
                value={searchInput}
                onChange={setSearchInput}
                placeholder="Search item SKU, name…"
                size="sm"
              />
              {canUpdate && isDraft && (
                <AppButton variant="primary" size="sm" onClick={handleOpenAdd}>
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-15 me-1" />
                  Add Line
                </AppButton>
              )}
              <ModelHistoryButton
                show={canAuditViewModel}
                onClick={lineModelHistoryModal.show}
              />
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-0">
          <TableView
            data={lines}
            columns={columns}
            actions={actions}
            loading={isLoading}
            emptyText="No line items found for this transfer."
          />

          {totalCount > 0 && (
            <div className="px-3 py-2 border-top">
              <PaginationBar
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize);
                  setPage(1);
                }}
              />
            </div>
          )}
        </CardBody>
      </Card>

      <LineEditorModal
        show={lineModal.open}
        onHide={() => {
          lineModal.hide();
          setEditingLine(null);
        }}
        onSubmit={handleSaveLine}
        companyId={companyId}
        sourceWarehouseId={sourceWarehouseId}
        destinationWarehouseId={destinationWarehouseId}
        requisitionId={requisitionId}
        lineItem={editingLine}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide();
          setLineToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        actionName="Remove Line Item"
        variant="danger"
        message={`Are you sure you want to remove "${lineToDelete?.item_name || 'this line item'}" from the transfer?`}
        submitting={deleting}
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide();
          setSelectedLineForHistory(null);
        }}
        fetchData={() => stockTransferApi.getLineHistory(selectedLineForHistory?.id)}
        modelName={
          selectedLineForHistory ? `Line Item: ${selectedLineForHistory.item_name || ''}` : ''
        }
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={stockTransferApi.getLineModelHistory}
        modelName="Stock Transfer Line Items"
      />
    </>
  );
}

export default LineItemsTable;
