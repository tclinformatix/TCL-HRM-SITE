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
import { materialIssueApi } from '../utils/materialIssueApi';
import { useLineItemsTable } from '../hooks/useLineItemsTable';
import LineEditorModal from './LineEditorModal';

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

  const invalidateLinesAndDetails = async () => {
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'lines', issueId] });
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'details', issueId] });
    await queryClient.invalidateQueries({ queryKey: [FEATURE_KEYS.MATERIAL_ISSUE] });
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
        await materialIssueApi.updateLine(issueId, editingLine.id, payload);
        showToast('Line item updated successfully.', 'success');
      } else {
        await materialIssueApi.addLine(issueId, payload);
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
      await materialIssueApi.deleteLine(issueId, lineToDelete.id);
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

  const { columns } = useLineItemsTable();

  const actions = useMemo(() => {
    const list = [];
    if (isDraft && canUpdate) {
      list.push(
        {
          key: 'edit',
          label: 'Edit Line',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          onClick: handleOpenEdit,
        },
        {
          key: 'delete',
          label: 'Delete Line',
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
          setHistoryLine(row);
          historyModal.show();
        },
      });
    }
    return list;
  }, [isDraft, canUpdate, canAuditView, deleteModal, historyModal]);

  return (
    <>
      <Card className="border mb-3" {...guideAnchor('material-issue/detail.lines')}>
        <CardHeader className="py-2 bg-light border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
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
                placeholder="Search by item name, SKU, serial…"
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
                  Add Line
                </AppButton>
              )}
              <ModelHistoryButton
                show={canAuditViewModel}
                size="sm"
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
                : 'No line items added yet.'
            }
            showSerial
            bordered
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
        projectCode={projectCode}
        requisitionId={requisitionId}
        sourceGrnId={sourceGrnId}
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
        message="Are you sure you want to delete this line item from the material issue?"
        submitting={deleting}
      />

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
