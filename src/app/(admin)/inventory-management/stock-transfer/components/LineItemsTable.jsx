'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CrudDocumentLinesSection,
  HistoryViewModal,
  ModelHistoryButton,
  PaginationBar,
  RecordHistoryModal,
  TableSearch,
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import { stockTransferApi } from '../utils/stockTransferApi';
import { useLineItemsTable } from '../hooks/useLineItemsTable';
import LineEditorModal from './LineEditorModal';

function StockTransferLineModalAdapter({ record, line, ...props }) {
  return <LineEditorModal {...props} lineItem={record || line || null} />;
}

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
  const [selectedLineForHistory, setSelectedLineForHistory] = useState(null);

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

  const lines = useMemo(() => linesResponse?.results || [], [linesResponse]);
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

  const handleAddLine = useCallback(
    async (payload) => {
      await stockTransferApi.addLine(transferId, payload);
      showToast('Line item added successfully.', 'success');
      await invalidateLinesAndHeader();
    },
    [transferId, invalidateLinesAndHeader]
  );

  const handleEditLine = useCallback(
    async (line, payload) => {
      await stockTransferApi.updateLine(transferId, line.id, payload);
      showToast('Line item updated successfully.', 'success');
      await invalidateLinesAndHeader();
    },
    [transferId, invalidateLinesAndHeader]
  );

  const handleDeleteLine = useCallback(
    async (line) => {
      await stockTransferApi.deleteLine(transferId, line.id);
      showToast('Line item removed successfully.', 'success');
      await invalidateLinesAndHeader();
    },
    [transferId, invalidateLinesAndHeader]
  );

  // Exact fixed-point sum of line costs on the active page
  const totalValue = useMemo(
    () => sumMoney(lines, 3, (l) => l?.total_cost ?? 0),
    [lines]
  );

  const { columns } = useLineItemsTable();
  const isEditable = Boolean(canUpdate && isDraft);

  const extraRowActions = useMemo(() => {
    if (!canAuditView) return [];
    return [
      {
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: (row) => {
          setSelectedLineForHistory(row);
          lineHistoryModal.show();
        },
      },
    ];
  }, [canAuditView, lineHistoryModal]);

  return (
    <>
      <CrudDocumentLinesSection
        mode="modal"
        title="Transfer Line Items"
        titleIcon="solar:box-minimalistic-broken"
        lines={lines}
        columns={columns}
        readOnly={!isEditable}
        canAdd={isEditable}
        canEdit={isEditable}
        canDelete={isEditable}
        addLabel="Add Line"
        loading={isLoading}
        showSerial={false}
        emptyText="No line items found for this transfer."
        LineModal={StockTransferLineModalAdapter}
        modalProps={{
          companyId,
          sourceWarehouseId,
          destinationWarehouseId,
          requisitionId,
        }}
        onAddLine={handleAddLine}
        onEditLine={handleEditLine}
        onDeleteLine={handleDeleteLine}
        deleteConfirmTitle="Remove Line Item"
        deleteConfirmMessage="Are you sure you want to remove this line item from the transfer?"
        extraRowActions={extraRowActions}
        totals={
          lines.length > 0
            ? { subtotal: totalValue, grandTotal: totalValue }
            : null
        }
        totalsProps={{
          decimals: 3,
          subtotalLabel: 'Lines Subtotal',
          totalLabel: 'Page Transfer Value',
        }}
        headerActions={
          <>
            <TableSearch
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search item SKU, name…"
              size="sm"
            />
            <ModelHistoryButton
              show={canAuditViewModel}
              onClick={lineModelHistoryModal.show}
            />
          </>
        }
        guideId="stock-transfer/detail.lines"
      />

      {totalCount > 0 && pagination.totalPage > 1 && (
        <div className="mb-3 px-2">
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
