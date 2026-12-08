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
  subMoney,
  sumMoney,
  useModal,
} from '@/core';
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi';
import { useLineItemsTable } from '../hooks/useLineItemsTable';
import LineEditorModal from './LineEditorModal';

function StockAdjustmentLineModalAdapter({ record, line, ...props }) {
  return <LineEditorModal {...props} lineItem={record || line || null} />;
}

export function LineItemsTable({
  isDraft = false,
  canUpdate = false,
  companyId = '',
  warehouseId = '',
  adjustmentId = '',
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
    () => ['stock-adjustment-lines', adjustmentId, pageSize, page, debouncedSearch],
    [adjustmentId, pageSize, page, debouncedSearch]
  );

  const { data: linesResponse, isLoading } = useQuery({
    queryKey: linesQueryKey,
    queryFn: () => stockAdjustmentApi.getLines(adjustmentId, pageSize, page, debouncedSearch),
    enabled: Boolean(adjustmentId),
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
    await queryClient.invalidateQueries({ queryKey: ['stock-adjustment-lines', adjustmentId] });
    await onRefresh?.();
  }, [queryClient, adjustmentId, onRefresh]);

  const handleAddLine = useCallback(
    async (payload) => {
      await stockAdjustmentApi.addLine(adjustmentId, payload);
      showToast('Line item added successfully.', 'success');
      await invalidateLinesAndHeader();
    },
    [adjustmentId, invalidateLinesAndHeader]
  );

  const handleEditLine = useCallback(
    async (line, payload) => {
      await stockAdjustmentApi.updateLine(adjustmentId, line.id, payload);
      showToast('Line item updated successfully.', 'success');
      await invalidateLinesAndHeader();
    },
    [adjustmentId, invalidateLinesAndHeader]
  );

  const handleDeleteLine = useCallback(
    async (line) => {
      await stockAdjustmentApi.deleteLine(adjustmentId, line.id);
      showToast('Line item removed successfully.', 'success');
      await invalidateLinesAndHeader();
    },
    [adjustmentId, invalidateLinesAndHeader]
  );

  // Exact fixed-point totals for Write-on (IN), Write-off (OUT), and Net value
  const totalsSummary = useMemo(() => {
    if (lines.length === 0) return null;
    const inTotal = sumMoney(
      lines.filter((l) => l?.direction === 'IN'),
      3,
      (l) => l?.total_cost ?? 0
    );
    const outTotal = sumMoney(
      lines.filter((l) => l?.direction === 'OUT'),
      3,
      (l) => l?.total_cost ?? 0
    );
    const netTotal = subMoney(inTotal, outTotal, 3);
    return {
      subtotal: inTotal,
      discount: outTotal,
      grandTotal: netTotal,
    };
  }, [lines]);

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
        title="Adjustment Line Items"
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
        emptyText="No line items found for this adjustment."
        LineModal={StockAdjustmentLineModalAdapter}
        modalProps={{ companyId, warehouseId }}
        onAddLine={handleAddLine}
        onEditLine={handleEditLine}
        onDeleteLine={handleDeleteLine}
        deleteConfirmTitle="Remove Line Item"
        deleteConfirmMessage="Are you sure you want to remove this line item from the adjustment?"
        extraRowActions={extraRowActions}
        totals={totalsSummary}
        totalsProps={{
          decimals: 3,
          subtotalLabel: 'Write-on (IN)',
          discountLabel: 'Write-off (OUT)',
          totalLabel: 'Page Net Adjustment Value',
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
        guideId="stock-adjustment/detail.lines"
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
        fetchData={() => stockAdjustmentApi.getLineHistory(selectedLineForHistory?.id)}
        modelName={
          selectedLineForHistory ? `Line Item: ${selectedLineForHistory.item_name || ''}` : ''
        }
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={stockAdjustmentApi.getLineModelHistory}
        modelName="Stock Adjustment Line Items"
      />
    </>
  );
}

export default LineItemsTable;
