'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  FEATURE_KEYS,
  HistoryViewModal,
  IconifyIcon,
  ModelHistoryButton,
  PaginationBar,
  RecordHistoryModal,
  TableSearch,
  TableView,
  applyServerErrors,
  guideAnchor,
  showToast,
  useModal,
} from '@/core';
import { openingStockApi } from '../utils/opening-stockApi';
import { useLineItemsTable } from '../hooks/useLineItemsTable';
import LineEditorModal from './LineEditorModal';
import { formatNumber } from '@/utils/numberFormatter';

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

  const editorModal = useModal();
  const [editingLine, setEditingLine] = useState(null);
  const [modalSubmitting, setModalSubmitting] = useState(false);

  const deleteModal = useModal();
  const [lineToDelete, setLineToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const invalidateLinesAndDetails = async () => {
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.OPENING_STOCK, 'lines', openingStockId] });
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.OPENING_STOCK, 'details', openingStockId] });
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.OPENING_STOCK] });
    if (typeof onLinesChange === 'function') {
      await onLinesChange();
    }
  };

  const handleOpenAdd = () => {
    setEditingLine(null);
    editorModal.show();
  };

  const handleOpenEdit = (line) => {
    setEditingLine(line);
    editorModal.show();
  };

  const handleEditorSubmit = async (payload, form) => {
    setModalSubmitting(true);
    try {
      if (editingLine?.id) {
        await openingStockApi.updateLine(openingStockId, editingLine.id, payload);
        showToast('Line item updated successfully.', 'success');
      } else {
        await openingStockApi.addLine(openingStockId, payload);
        showToast('Line item added successfully.', 'success');
      }
      editorModal.hide();
      setEditingLine(null);
      await invalidateLinesAndDetails();
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.message || 'Failed to save line item.', 'danger');
      }
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!lineToDelete?.id) return;
    setDeleting(true);
    try {
      await openingStockApi.deleteLine(openingStockId, lineToDelete.id);
      showToast('Line item deleted successfully.', 'success');
      deleteModal.hide();
      setLineToDelete(null);
      await invalidateLinesAndDetails();
    } catch (err) {
      showToast(err?.message || 'Failed to delete line item.', 'danger');
    } finally {
      setDeleting(false);
    }
  };

  const totalCost = useMemo(
    () => lines.reduce((sum, line) => sum + (Number(line.total_cost) || 0), 0),
    [lines]
  );

  const { columns } = useLineItemsTable();

  const actions = useMemo(() => {
    const list = [];
    if (isDraft && canUpdate) {
      list.push(
        {
          key: 'edit',
          label: 'Edit',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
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
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: (row) => {
          setHistoryLine(row);
          historyModal.show();
        },
      });
    }
    return list;
  }, [isDraft, canUpdate, canAuditView, deleteModal, historyModal]);

  const footerCells = useMemo(() => {
    if (lines.length === 0) return null;
    const hasActionsCol = actions.length > 0;
    return [
      {
        colSpan: 9,
        content: 'Grand Total',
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
  }, [lines.length, totalCost, actions.length]);

  return (
    <>
      <Card className="border mb-3" {...guideAnchor('opening-stock/detail.lines')}>
        <CardHeader className="py-2 bg-light border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:box-minimalistic-broken" className="text-primary fs-18" />
              <h6 className="mb-0 fs-13 fw-bold text-dark">Line Items</h6>
              <span className="badge bg-primary-subtle text-primary rounded-pill px-2 py-1 fs-10 fw-semibold align-middle">
                {pagination.totalRecords} {pagination.totalRecords === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
              <TableSearch
                value={searchText}
                onChange={setSearchText}
                placeholder="Search by line no, item name, item SKU…"
                width={260}
                bgClass="bg-white"
              />
              {isDraft && canUpdate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  onClick={handleOpenAdd}
                >
                  Add Item
                </AppButton>
              )}
              <ModelHistoryButton
                show={canAuditViewModel}
                size="sm"
                className="d-inline-flex align-items-center text-nowrap gap-1 shadow-sm"
                onClick={modelHistoryModal.show}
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
            emptyText={
              debouncedSearch
                ? 'No line items match your search query.'
                : 'No line items added yet. Click "Add Item" to add a new line item.'
            }
            showSerial={false}
            footerCells={footerCells}
          />

          {lines.length > 0 && (
            <div className="py-2 px-3 border-top">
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
        </CardBody>
      </Card>

      <LineEditorModal
        show={editorModal.open}
        onHide={() => {
          if (!modalSubmitting) {
            editorModal.hide();
            setEditingLine(null);
          }
        }}
        onSubmit={handleEditorSubmit}
        companyId={companyId}
        warehouseId={warehouseId}
        lineItem={editingLine}
        submitting={modalSubmitting}
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          if (!deleting) {
            deleteModal.hide();
            setLineToDelete(null);
          }
        }}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        variant="danger"
        message="Are you sure you want to delete this line item from the opening stock entry?"
        submitting={deleting}
      />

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
