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
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import { materialIssueApi } from '../utils/materialIssueApi';
import { useLineItemsTable } from '../hooks/useLineItemsTable';
import LineEditorModal from './LineEditorModal';

function MaterialIssueLineModalAdapter({ record, line, ...props }) {
  return <LineEditorModal {...props} lineItem={record || line || null} />;
}

export function LineItemsTable({
  isDraft = false,
  canUpdate = false,
  companyId = '',
  projectCode = '',
  requisitionId = '',
  sourceGrnId = '',
  warehouseId = '',
  issueId = '',
  canAuditView = false,
  canAuditViewModel = false,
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
    () => [FEATURE_KEYS.MATERIAL_ISSUE, 'lines', issueId, pageSize, pageNo, debouncedSearch],
    [issueId, pageSize, pageNo, debouncedSearch]
  );

  const { data: linesResponse, isLoading } = useQuery({
    queryKey,
    queryFn: () =>
      materialIssueApi.fetchLines(issueId, {
        page_size: pageSize,
        page: pageNo,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
    enabled: Boolean(issueId),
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
      queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'lines', issueId],
    });
    await queryClient.invalidateQueries({
      queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'details', issueId],
    });
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.MATERIAL_ISSUE] });
    if (typeof onLinesChange === 'function') {
      await onLinesChange();
    }
  }, [issueId, onLinesChange, queryClient]);

  const handleAddLine = useCallback(
    async (payload) => {
      await materialIssueApi.addLine(issueId, payload);
      showToast('Line item added successfully.', 'success');
      await invalidateLinesAndDetails();
    },
    [issueId, invalidateLinesAndDetails]
  );

  const handleEditLine = useCallback(
    async (line, payload) => {
      await materialIssueApi.updateLine(issueId, line.id, payload);
      showToast('Line item updated successfully.', 'success');
      await invalidateLinesAndDetails();
    },
    [issueId, invalidateLinesAndDetails]
  );

  const handleDeleteLine = useCallback(
    async (line) => {
      await materialIssueApi.deleteLine(issueId, line.id);
      showToast('Line item deleted successfully.', 'success');
      await invalidateLinesAndDetails();
    },
    [issueId, invalidateLinesAndDetails]
  );

  // Exact fixed-point sum via sumMoney — actual finalized cost when approved, indicative when draft
  const hasActualCost = useMemo(
    () => lines.some((line) => Number(line?.total_cost) > 0),
    [lines]
  );
  const totalValue = useMemo(
    () =>
      sumMoney(lines, 3, (line) =>
        Number(line?.total_cost) > 0 ? line.total_cost : line?.indicative_total_cost ?? 0
      ),
    [lines]
  );

  const { columns } = useLineItemsTable();
  const isEditable = Boolean(isDraft && canUpdate);

  const extraRowActions = useMemo(() => {
    if (!canAuditView) return [];
    return [
      {
        key: 'history',
        label: 'View Line History',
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
        addLabel="Add Line"
        loading={isLoading}
        showSerial={true}
        emptyText={
          debouncedSearch
            ? 'No line items match your search query.'
            : 'No line items added yet.'
        }
        LineModal={MaterialIssueLineModalAdapter}
        modalProps={{
          companyId,
          projectCode,
          requisitionId,
          sourceGrnId,
          warehouseId,
        }}
        onAddLine={handleAddLine}
        onEditLine={handleEditLine}
        onDeleteLine={handleDeleteLine}
        deleteConfirmTitle="Delete Material Issue Line"
        deleteConfirmMessage="Are you sure you want to delete this line item from the material issue?"
        extraRowActions={extraRowActions}
        totals={
          lines.length > 0
            ? { subtotal: totalValue, grandTotal: totalValue }
            : null
        }
        totalsProps={{
          decimals: 3,
          subtotalLabel: hasActualCost ? 'Lines Subtotal' : 'Indicative Subtotal',
          totalLabel: hasActualCost ? 'Page Consumed Value' : 'Indicative Page Value',
        }}
        headerActions={
          <>
            <TableSearch
              value={searchText}
              onChange={setSearchText}
              placeholder="Search by item name, SKU, serial…"
              width={260}
              bgClass="bg-white"
            />
            <ModelHistoryButton
              show={canAuditViewModel}
              size="sm"
              onClick={modelHistoryModal.show}
            />
          </>
        }
        guideId="material-issue/detail.lines"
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
        fetchData={() => materialIssueApi.getLineHistory(historyLine?.id)}
        modelName={historyLine ? `Line Item: ${historyLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={materialIssueApi.getLineModelHistory}
        modelName="Material Issue Line Items"
      />
    </>
  );
}

export default LineItemsTable;
