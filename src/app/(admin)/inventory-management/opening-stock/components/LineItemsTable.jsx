'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CrudDocumentLinesSection,
  FEATURE_KEYS,
  HistoryViewModal,
  ModelHistoryButton,
  PaginationBar,
  RecordHistoryModal,
  TableSearch,
  formatNumber,
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import { openingStockApi } from '../utils/opening-stockApi';
import { useLineItemsTable } from '../hooks/useLineItemsTable';
import LineEditorModal from './LineEditorModal';

function OpeningStockLineModalAdapter({ record, line, ...props }) {
  return <LineEditorModal {...props} lineItem={record || line || null} />;
}

export function LineItemsTable({
  isDraft = false,
  canUpdate = false,
  canAuditView = false,
  canAuditViewModel = false,
  companyId = '',
  warehouseId = '',
  openingStockId = '',
  onLinesChange,
}) {
  const queryClient = useQueryClient();
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const historyModal = useModal();
  const [historyLine, setHistoryLine] = useState(null);
  const modelHistoryModal = useModal();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPageNo(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  const queryKey = useMemo(
    () => [FEATURE_KEYS.OPENING_STOCK, 'lines', openingStockId, pageSize, pageNo, debouncedSearch],
    [openingStockId, pageSize, pageNo, debouncedSearch]
  );

  const { data: linesResponse, isLoading } = useQuery({
    queryKey,
    queryFn: () =>
      openingStockApi.getLines(openingStockId, {
        page_size: pageSize,
        page: pageNo,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
    enabled: Boolean(openingStockId),
  });

  const lines = useMemo(() => linesResponse?.results || [], [linesResponse]);
  const pagination = useMemo(() => {
    const totalPages = linesResponse?.total_pages || 1;
    return {
      currentPage: linesResponse?.current_page || pageNo,
      totalPage: totalPages,
      previousPage: pageNo > 1 ? pageNo - 1 : null,
      nextPage: pageNo < totalPages ? pageNo + 1 : null,
      totalRecords: linesResponse?.count ?? lines.length,
    };
  }, [linesResponse, pageNo, lines.length]);

  const invalidateLinesAndDetails = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: [FEATURE_KEYS.OPENING_STOCK, 'lines', openingStockId],
    });
    await queryClient.invalidateQueries({
      queryKey: [FEATURE_KEYS.OPENING_STOCK, 'details', openingStockId],
    });
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.OPENING_STOCK] });
    if (typeof onLinesChange === 'function') {
      await onLinesChange();
    }
  }, [openingStockId, onLinesChange, queryClient]);

  const handleAddLine = useCallback(
    async (payload) => {
      await openingStockApi.addLine(openingStockId, payload);
      showToast('Line item added successfully.', 'success');
      await invalidateLinesAndDetails();
    },
    [openingStockId, invalidateLinesAndDetails]
  );

  const handleEditLine = useCallback(
    async (line, payload) => {
      await openingStockApi.updateLine(openingStockId, line.id, payload);
      showToast('Line item updated successfully.', 'success');
      await invalidateLinesAndDetails();
    },
    [openingStockId, invalidateLinesAndDetails]
  );

  const handleDeleteLine = useCallback(
    async (line) => {
      await openingStockApi.deleteLine(openingStockId, line.id);
      showToast('Line item deleted successfully.', 'success');
      await invalidateLinesAndDetails();
    },
    [openingStockId, invalidateLinesAndDetails]
  );

  // Exact fixed-point sum via sumMoney to avoid IEEE-754 float drift
  const totalCost = useMemo(
    () => sumMoney(lines, 3, (line) => line?.total_cost ?? 0),
    [lines]
  );

  const { columns } = useLineItemsTable();
  const isEditable = Boolean(isDraft && canUpdate);

  const footerCells = useMemo(() => {
    if (lines.length === 0) return null;
    const hasActionsCol = isEditable || canAuditView;
    return [
      {
        colSpan: 9,
        content: 'Page Total',
        align: 'end',
        className: 'text-muted small pe-3 fw-bold',
      },
      {
        colSpan: 1,
        content: (
          <span className="pe-2">
            {formatNumber(totalCost, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
          </span>
        ),
        align: 'end',
        className: 'font-monospace text-success fw-bold',
      },
      { colSpan: 1, content: '' },
      ...(hasActionsCol ? [{ colSpan: 1, content: '' }] : []),
    ];
  }, [lines.length, totalCost, isEditable, canAuditView]);

  const extraRowActions = useMemo(() => {
    if (!canAuditView) return [];
    return [
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: (row) => {
          setHistoryLine(row);
          historyModal.show();
        },
      },
    ];
  }, [canAuditView, historyModal]);

  return (
    <>
      <CrudDocumentLinesSection
        mode="modal"
        title="Line Items"
        titleIcon="solar:box-minimalistic-broken"
        lines={lines}
        columns={columns}
        readOnly={!isEditable}
        canAdd={isEditable}
        canEdit={isEditable}
        canDelete={isEditable}
        addLabel="Add Item"
        loading={isLoading}
        showSerial={false}
        footerCells={footerCells}
        emptyText={
          debouncedSearch
            ? 'No line items match your search query.'
            : 'No line items added yet. Click "Add Item" to add a new line item.'
        }
        LineModal={OpeningStockLineModalAdapter}
        modalProps={{ companyId, warehouseId }}
        onAddLine={handleAddLine}
        onEditLine={handleEditLine}
        onDeleteLine={handleDeleteLine}
        deleteConfirmTitle="Delete Opening Stock Line"
        deleteConfirmMessage="Are you sure you want to delete this line item from the opening stock entry?"
        extraRowActions={extraRowActions}
        totals={
          lines.length > 0
            ? { subtotal: totalCost, grandTotal: totalCost }
            : null
        }
        totalsProps={{
          decimals: 3,
          subtotalLabel: 'Lines Subtotal',
          totalLabel: 'Total Opening Value',
        }}
        headerActions={
          <>
            <TableSearch
              value={searchText}
              onChange={setSearchText}
              placeholder="Search by line no, item name, item SKU…"
              width={260}
              bgClass="bg-white"
            />
            <ModelHistoryButton
              show={canAuditViewModel}
              size="sm"
              className="d-inline-flex align-items-center text-nowrap gap-1 shadow-sm"
              onClick={modelHistoryModal.show}
            />
          </>
        }
        guideId="opening-stock/detail.lines"
      />

      {lines.length > 0 && pagination.totalPage > 1 && (
        <div className="mb-3 px-2">
          <PaginationBar
            info={pagination}
            onPage={setPageNo}
            pageSize={pageSize}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPageNo(1);
            }}
          />
        </div>
      )}

      <RecordHistoryModal
        show={historyModal.open}
        onHide={() => {
          historyModal.hide();
          setHistoryLine(null);
        }}
        fetchData={() => openingStockApi.getLineHistory(historyLine?.id)}
        modelName={historyLine ? `Line Item: ${historyLine.item_name}` : ''}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={openingStockApi.getLineModelHistory}
      />
    </>
  );
}

export default LineItemsTable;
