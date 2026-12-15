'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppModal,
  CrudDetailsPage,
  FEATURE_KEYS,
  RecordHistoryModal,
  UniversalSearchableDropdown,
  downloadBlob,
  formatAmount,
  guideAnchor,
  openPdfPreview,
  readEventValue,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import useTimedState from '@/hooks/useTimedState';
import MaterialIssueConsumptionPanel from '@/components/views/MaterialIssueConsumptionPanel';
import RequisitionStockTransferPanel from '@/components/views/RequisitionStockTransferPanel';
import RequisitionPurchaseOrderPanel from '@/components/views/RequisitionPurchaseOrderPanel';
import { REQUISITION_LIST_CONFIG } from '../../requisition-list/config/module.config';
import { raisedRequisitionApi } from '../../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi';
import { REQUISITION_DETAIL_CONFIG } from './config/detail.config';
import { detailsApi } from './utils/detailsApi';
import LineItemsSection from './components/LineItemsSection';
import EditRequisitionModal from './modals/EditRequisitionModal';
import AddEditLineItemModal from './modals/AddEditLineItemModal';
import ItemRequisitionHistoryModal from './modals/ItemRequisitionHistoryModal';
import RaiseLineItemsForPoModal from './modals/RaiseLineItemsForPoModal';
import AdjustQuantitiesModal from './modals/AdjustQuantitiesModal';
import QuantityAdjustmentHistoryModal from './modals/QuantityAdjustmentHistoryModal';

export default function RequisitionDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const from = searchParams.get('from');

  const { can: canRaise } = useFeaturePermissions('raised-requisitions-for-purchase', ['create']);

  // ── Modals ─────────────────────────────────────────────────────────────
  const addItemModal = useModal();
  const editItemModal = useModal();
  const deleteItemModal = useModal();
  const lineItemHistoryModal = useModal();
  const itemRequisitionHistoryModal = useModal();
  const summaryModal = useModal();
  const raiseForPoModal = useModal();
  const adjustQtyModal = useModal();
  const adjustHistoryModal = useModal();

  // ── Local UI state ─────────────────────────────────────────────────────
  const [submitting, setSubmitting] = useState(false);
  const [addItemSubmittingAction, setAddItemSubmittingAction] = useState(null);
  const [addItemResetToken, setAddItemResetToken] = useState(0);
  const [modalError, setModalError] = useTimedState('');
  const [summaryError, setSummaryError] = useTimedState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [lineItemSearch, setLineItemSearch] = useState('');
  const [selectedLineIds, setSelectedLineIds] = useState([]);
  const [headerType, setHeaderType] = useState('');
  const [summarySubmitting, setSummarySubmitting] = useState(false);
  const [raisingForPo, setRaisingForPo] = useState(false);
  const [raiseForPoError, setRaiseForPoError] = useTimedState('');
  const [selectionMode, setSelectionMode] = useState(null);
  const [adjustingQty, setAdjustingQty] = useState(false);

  useEffect(() => {
    setSelectedLineIds([]);
  }, [selectionMode]);

  // ── Line Items & Header Types Queries ──────────────────────────────────
  const linesQueryKey = useMemo(
    () => [FEATURE_KEYS.REQUISITION_LIST, 'line-items', id],
    [id]
  );

  const {
    data: lineItemsData,
    isLoading: loadingItems,
    refetch: refetchLineItems,
  } = useQuery({
    queryKey: linesQueryKey,
    queryFn: () => detailsApi.getLineItems(id),
    enabled: Boolean(id),
  });

  const lineItems = useMemo(() => lineItemsData?.items || [], [lineItemsData]);
  const lineItemsTotal = lineItemsData?.total ?? null;

  const { data: headerTypesData } = useQuery({
    queryKey: [FEATURE_KEYS.REQUISITION_LIST, 'line-header-types'],
    queryFn: () => detailsApi.getLineHeaderTypes(),
    staleTime: 5 * 60 * 1000,
  });

  const headerTypeOptions = useMemo(() => {
    const headerTypeMap = headerTypesData?.header_type || {};
    return Object.entries(headerTypeMap).map(([value, label]) => ({ value, label }));
  }, [headerTypesData]);

  // ── Declarative Detail Config & Fallback URL ───────────────────────────
  const detailConfig = useMemo(() => {
    const issueId = searchParams.get('issueId');
    const company = searchParams.get('company') || '';
    let fallbackUrl = '/requisition-management/requisition-list';
    if (from === 'approved') {
      fallbackUrl = '/requisition-management/approved-requisitions';
    } else if ((from === 'material-issue' || issueId) && issueId) {
      fallbackUrl = `/inventory-management/material-issue/${issueId}?company=${company}`;
    }
    return {
      ...REQUISITION_DETAIL_CONFIG,
      fallbackUrl,
    };
  }, [from, searchParams]);

  // ── Client-side Line Item Search & Selection ───────────────────────────
  const filteredLineItems = useMemo(() => {
    if (!lineItemSearch.trim()) return lineItems;
    const q = lineItemSearch.toLowerCase();
    return lineItems.filter((li) => {
      const nameMatch = li.item_name?.toLowerCase().includes(q);
      const skuMatch = li.item_sku?.toLowerCase().includes(q);
      const typeMatch = li.item_type_display?.toLowerCase().includes(q);
      const hasTotal =
        li.line_total !== null && li.line_total !== undefined && !Number.isNaN(Number(li.line_total));
      const totalRawMatch = hasTotal && String(li.line_total).toLowerCase().includes(q);
      const totalFormattedMatch = hasTotal && formatAmount(li.line_total).toLowerCase().includes(q);
      const remarksMatch = li.requisition_remarks?.toLowerCase().includes(q);
      return (
        nameMatch ||
        skuMatch ||
        typeMatch ||
        totalRawMatch ||
        totalFormattedMatch ||
        remarksMatch
      );
    });
  }, [lineItems, lineItemSearch]);

  const selectableLineItemIds = useMemo(() => {
    if (selectionMode === 'summary') {
      return lineItems.filter((li) => li.can_add_to_summary).map((li) => li.id);
    }
    if (selectionMode === 'po') {
      return lineItems.map((li) => li.id);
    }
    return [];
  }, [lineItems, selectionMode]);

  const visibleSelectableIds = useMemo(() => {
    if (selectionMode === 'summary') {
      return filteredLineItems.filter((li) => li.can_add_to_summary).map((li) => li.id);
    }
    if (selectionMode === 'po') {
      return filteredLineItems.map((li) => li.id);
    }
    return [];
  }, [filteredLineItems, selectionMode]);

  const allSelected =
    visibleSelectableIds.length > 0 &&
    visibleSelectableIds.every((lineId) => selectedLineIds.includes(lineId));
  const someSelected = visibleSelectableIds.some((lineId) => selectedLineIds.includes(lineId));

  useEffect(() => {
    if (selectionMode && !selectableLineItemIds.length) {
      setSelectedLineIds([]);
      return;
    }
    if (selectionMode) {
      setSelectedLineIds((prev) => prev.filter((lineId) => selectableLineItemIds.includes(lineId)));
    }
  }, [selectableLineItemIds, selectionMode]);

  const selectedLineItems = useMemo(
    () => lineItems.filter((li) => selectedLineIds.includes(li.id)),
    [lineItems, selectedLineIds]
  );

  // ── Header Actions & Export Handlers ───────────────────────────────────
  const actions = useMemo(
    () => [
      {
        key: 'submit',
        permission: 'submit',
        visibleWhen: (record) => Boolean(record?.can_submit),
        confirm: {
          title: 'Submit Requisition',
          message:
            'Submit this requisition for approval? This locks further edits and starts the signatory workflow.',
          confirmLabel: 'Submit',
          variant: 'success',
          irreversible: false,
        },
      },
      {
        key: 'reopen',
        label: 'Reopen for Revision',
        permission: 'update',
        requiresReason: false,
        visibleWhen: (record) =>
          Boolean(record?.can_reopen || record?.requisition_status === 'REJECTED'),
        confirm: {
          title: 'Reopen for Revision',
          message:
            'Are you sure you want to reopen this requisition for revision? This moves it back to Draft so it can be edited and resubmitted.',
          confirmLabel: 'Reopen',
          variant: 'warning',
          irreversible: false,
        },
      },
      {
        key: 'export',
        label: 'Export PDF',
        icon: 'solar:file-text-broken',
      },
      {
        key: 'excel_export',
        label: 'Export Excel',
        permission: 'export',
        icon: 'solar:file-download-broken',
      },
      {
        key: 'edit',
        visibleWhen: (record) => Boolean(record?.can_edit),
      },
      {
        key: 'delete',
        visibleWhen: (record) => Boolean(record?.can_delete),
      },
      { key: 'history' },
    ],
    []
  );

  const handleExportPdf = useCallback(() => {
    if (!id) return;
    try {
      openPdfPreview({ source: detailsApi.pdfPreviewSource, id });
      showToast('Requisition PDF opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export PDF.', 'danger');
    }
  }, [id]);

  const handleExportExcel = useCallback(async () => {
    if (!id) return;
    try {
      const { blob, filename } = await detailsApi.exportExcel(id);
      downloadBlob(blob, filename || `requisition-${id}.xlsx`);
    } catch (err) {
      showToast(err?.message || 'Failed to export Excel.', 'danger');
    }
  }, [id]);

  const customHandlers = useMemo(
    () => ({
      export: handleExportPdf,
      excel_export: handleExportExcel,
    }),
    [handleExportPdf, handleExportExcel]
  );

  // ── Line Item Mutations ────────────────────────────────────────────────
  const invalidateAll = useCallback(
    async (reload) => {
      await queryClient.invalidateQueries({ queryKey: linesQueryKey });
      await refetchLineItems();
      await reload?.();
    },
    [queryClient, linesQueryKey, refetchLineItems]
  );

  const handleAddLineItem = useCallback(
    async (payload, { addNew = false } = {}, reload) => {
      setSubmitting(true);
      setAddItemSubmittingAction(addNew ? 'saveAndNew' : 'save');
      setModalError('');
      try {
        await detailsApi.createLineItem({ ...payload, requisition: id });
        showToast('Line item added successfully.', 'success');
        if (addNew) {
          setAddItemResetToken((t) => t + 1);
        } else {
          addItemModal.hide();
        }
        await invalidateAll(reload);
      } catch (err) {
        setModalError(err?.message || 'Failed to add line item.');
      } finally {
        setSubmitting(false);
        setAddItemSubmittingAction(null);
      }
    },
    [id, addItemModal, invalidateAll, setModalError]
  );

  const handleEditLineItem = useCallback(
    async (payload, reload) => {
      if (!selectedItem?.id) return;
      setSubmitting(true);
      setModalError('');
      try {
        await detailsApi.updateLineItem(selectedItem.id, payload);
        editItemModal.hide();
        setSelectedItem(null);
        showToast('Line item updated successfully.', 'success');
        await invalidateAll(reload);
      } catch (err) {
        setModalError(err?.message || 'Failed to update line item.');
      } finally {
        setSubmitting(false);
      }
    },
    [selectedItem, editItemModal, invalidateAll, setModalError]
  );

  const handleDeleteLineItemConfirm = useCallback(
    async (reload) => {
      if (!selectedItem?.id) return;
      setSubmitting(true);
      setModalError('');
      try {
        await detailsApi.deleteLineItem(selectedItem.id);
        deleteItemModal.hide();
        setSelectedItem(null);
        showToast('Line item removed successfully.', 'success');
        await invalidateAll(reload);
      } catch (err) {
        setModalError(err?.message || 'Failed to delete line item.');
      } finally {
        setSubmitting(false);
      }
    },
    [selectedItem, deleteItemModal, invalidateAll, setModalError]
  );

  const handleRefreshBudget = useCallback(async () => {
    try {
      await detailsApi.refreshBudgetSnapshot(id);
      await refetchLineItems();
      showToast('Budget figures refreshed.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to refresh budget figures.', 'danger');
    }
  }, [id, refetchLineItems]);

  const handleToggleRow = useCallback((item, checked) => {
    const rowId = item.id;
    if (!rowId) return;
    setSelectedLineIds((prev) =>
      checked ? Array.from(new Set([...prev, rowId])) : prev.filter((x) => x !== rowId)
    );
  }, []);

  const handleToggleAll = useCallback(
    (checked) => {
      setSelectedLineIds((prev) => {
        const isIndeterminate = !allSelected && someSelected;
        if (isIndeterminate) {
          return prev.filter((x) => !visibleSelectableIds.includes(x));
        }
        if (checked) {
          return Array.from(new Set([...prev, ...visibleSelectableIds]));
        }
        return prev.filter((x) => !visibleSelectableIds.includes(x));
      });
    },
    [visibleSelectableIds, allSelected, someSelected]
  );

  const handleOpenSummary = useCallback(() => {
    if (!selectedLineIds.length) {
      showToast('Select at least one line item to add to summary.', 'warning');
      return;
    }
    setSummaryError('');
    summaryModal.show();
  }, [selectedLineIds.length, setSummaryError, summaryModal]);

  const handleSubmitSummary = useCallback(async () => {
    if (!selectedLineIds.length) {
      setSummaryError('Select at least one line item to add to summary.');
      return;
    }
    if (!headerType) {
      setSummaryError('Header type is required.');
      return;
    }
    setSummarySubmitting(true);
    setSummaryError('');
    try {
      await detailsApi.addMultipleToToday({
        requisition_lines: selectedLineIds,
        header_type: headerType,
      });
      showToast("Added to today's summary successfully.", 'success');
      setSelectedLineIds([]);
      setHeaderType('');
      summaryModal.hide();
      setSelectionMode(null);
      await refetchLineItems();
    } catch (err) {
      setSummaryError(err?.message || 'Failed to add to summary.');
    } finally {
      setSummarySubmitting(false);
    }
  }, [selectedLineIds, headerType, summaryModal, refetchLineItems, setSummaryError]);

  const handleOpenRaiseForPo = useCallback(() => {
    if (!selectedLineIds.length) {
      showToast('Select at least one line item to raise for PO.', 'warning');
      return;
    }
    setRaiseForPoError('');
    raiseForPoModal.show();
  }, [selectedLineIds.length, setRaiseForPoError, raiseForPoModal]);

  const handleRaiseLineItemsForPo = useCallback(
    async (modalPayload, record, reload) => {
      setRaisingForPo(true);
      setRaiseForPoError('');
      try {
        const payload = {
          requisition_id: id,
          raise_entire: false,
          line_item_ids: selectedLineIds,
          remarks: modalPayload.remarks,
        };
        const result = await raisedRequisitionApi.create(payload);
        raiseForPoModal.hide();
        setSelectionMode(null);
        showToast('Successfully raised requisition line items for Purchase Order.', 'success');

        const company = record?.company_id || '';
        if (result?.id) {
          router.push(
            `/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${company}&from=approved-requisitions`
          );
        } else {
          await invalidateAll(reload);
        }
      } catch (err) {
        setRaiseForPoError(err?.message || 'Failed to raise line items for Purchase Order.');
      } finally {
        setRaisingForPo(false);
      }
    },
    [id, selectedLineIds, router, invalidateAll, raiseForPoModal, setRaiseForPoError]
  );

  const handleAdjustQuantities = useCallback(
    async (payload, reload) => {
      setAdjustingQty(true);
      try {
        const result = await detailsApi.adjustLineQuantities(id, payload);
        adjustQtyModal.hide();
        showToast(result?.message || 'Quantities adjusted.', 'success');
        (result?.warnings || []).forEach((w) => showToast(w?.message || String(w), 'warning'));
        await invalidateAll(reload);
      } catch (err) {
        showToast(err?.message || 'Failed to adjust quantities.', 'danger');
      } finally {
        setAdjustingQty(false);
      }
    },
    [id, adjustQtyModal, invalidateAll]
  );

  const fetchQuantityAdjustments = useCallback(() => detailsApi.getQuantityAdjustments(id), [id]);

  return (
    <CrudDetailsPage
      config={REQUISITION_LIST_CONFIG}
      detailConfig={detailConfig}
      api={detailsApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={EditRequisitionModal}
      onSignatorySuccess={() => refetchLineItems()}
      afterSections={({ record, can }) => {
        const companyId = record?.company_id || searchParams.get('company') || '';
        const canEdit = Boolean(can?.update && record?.can_edit);
        const canShowAddToSummary = ['APPROVED', 'SUBMITTED'].includes(record?.requisition_status);
        const canShowRaiseForPo = Boolean(canRaise?.create);
        const canAdjustQuantities = Boolean(record?.can_adjust_quantities);

        return (
          <Row className="gy-3 mb-3">
            <Col xs={12} {...guideAnchor('requisition-list/detail.items')}>
              <LineItemsSection
                requisition={record}
                lineItems={filteredLineItems}
                lineTotal={lineItemsTotal}
                loading={loadingItems}
                canEdit={canEdit}
                canAuditView={Boolean(can?.auditView)}
                canViewRequisitionList={Boolean(can?.view)}
                selectedLineIds={selectedLineIds}
                allSelected={allSelected}
                someSelected={someSelected}
                selectableCount={visibleSelectableIds.length}
                onToggleAll={handleToggleAll}
                onToggleRow={handleToggleRow}
                onOpenSummary={handleOpenSummary}
                onOpenRaiseForPo={handleOpenRaiseForPo}
                searchText={lineItemSearch}
                onSearchChange={setLineItemSearch}
                onClearSearch={() => setLineItemSearch('')}
                selectionMode={selectionMode}
                setSelectionMode={setSelectionMode}
                canShowAddToSummary={canShowAddToSummary}
                canShowRaiseForPo={canShowRaiseForPo}
                onAddItem={() => {
                  setModalError('');
                  setAddItemResetToken(0);
                  addItemModal.show();
                }}
                onEditItem={(item) => {
                  setSelectedItem(item);
                  setModalError('');
                  editItemModal.show();
                }}
                onDeleteItem={(item) => {
                  setSelectedItem(item);
                  setModalError('');
                  deleteItemModal.show();
                }}
                onViewHistory={(item) => {
                  setSelectedItem(item);
                  lineItemHistoryModal.show();
                }}
                onItemHistory={(item) => {
                  setSelectedItem(item);
                  itemRequisitionHistoryModal.show();
                }}
                onRefreshBudget={handleRefreshBudget}
                canRefreshBudget={record?.requisition_status === 'DRAFT'}
                canAdjustQuantities={canAdjustQuantities}
                onAdjustQuantities={adjustQtyModal.show}
                adjustmentCount={record?.quantity_adjustment_count ?? 0}
                onViewAdjustments={adjustHistoryModal.show}
              />
            </Col>

            {/* Procurement trail — purchase orders raised against this requisition */}
            <Col xs={12} {...guideAnchor('requisition-list/detail.trails')}>
              <RequisitionPurchaseOrderPanel
                fetchFn={detailsApi.getPurchaseOrders}
                recordId={record?.id}
                companyId={companyId}
              />
            </Col>

            {/* Fulfilment trail — material issues raised against this requisition */}
            <Col xs={12}>
              <MaterialIssueConsumptionPanel
                fetchFn={detailsApi.getMaterialIssues}
                recordId={record?.id}
                companyId={companyId}
                title="Material Issues (Fulfilment)"
                emptyText="No material has been issued against this requisition yet."
                showQuantity={false}
              />
            </Col>

            {/* Delivery trail — stock transfers delivering against this requisition */}
            <Col xs={12}>
              <RequisitionStockTransferPanel
                fetchFn={detailsApi.getStockTransfers}
                recordId={record?.id}
                companyId={companyId}
              />
            </Col>
          </Row>
        );
      }}
      extraModals={({ record, reload }) => (
        <>
          <AddEditLineItemModal
            show={addItemModal.open}
            onHide={() => {
              addItemModal.hide();
              setModalError('');
              setAddItemResetToken(0);
            }}
            onSave={(payload, opts) => handleAddLineItem(payload, opts, reload)}
            mode="add"
            requisition={record}
            submitting={submitting}
            submittingAction={addItemSubmittingAction}
            resetToken={addItemResetToken}
            error={modalError}
          />

          <AddEditLineItemModal
            show={editItemModal.open}
            onHide={() => {
              editItemModal.hide();
              setSelectedItem(null);
              setModalError('');
            }}
            onSave={(payload) => handleEditLineItem(payload, reload)}
            mode="edit"
            lineItem={selectedItem}
            requisition={record}
            submitting={submitting}
            error={modalError}
          />

          <ActionConfirmModal
            show={deleteItemModal.open}
            actionName="Remove"
            actionTimeName="Removing..."
            variant="danger"
            icon="solar:trash-bin-minimalistic-broken"
            title="Remove Line Item"
            message="Are you sure you want to remove this line item from the requisition?"
            itemName={selectedItem?.item_name || '—'}
            submitting={submitting}
            error={modalError}
            onHide={() => {
              deleteItemModal.hide();
              setSelectedItem(null);
              setModalError('');
            }}
            onConfirm={() => handleDeleteLineItemConfirm(reload)}
          />

          <RecordHistoryModal
            show={lineItemHistoryModal.open}
            modelName={
              selectedItem
                ? `Line Item — ${selectedItem.item_name || `Line ${selectedItem.line_no}`}`
                : 'Line Item'
            }
            fetchData={() => detailsApi.getLineItemHistory(selectedItem?.id)}
            onHide={() => {
              lineItemHistoryModal.hide();
              setSelectedItem(null);
            }}
          />

          <ItemRequisitionHistoryModal
            show={itemRequisitionHistoryModal.open}
            onHide={() => {
              itemRequisitionHistoryModal.hide();
              setSelectedItem(null);
            }}
            companyId={record?.company_id}
            item_id={selectedItem?.requisition_item}
            project_code={record?.project_code}
            item_type={selectedItem?.requisition_item_type}
            project_work_id={selectedItem?.project_work}
            boq_header_line_item_id={selectedItem?.boq_header_line_item_id}
            budgeting_line_item_id={selectedItem?.budgeting_line_item_id}
            status={record?.requisition_status}
          />

          <AppModal
            show={summaryModal.open}
            onHide={() => {
              summaryModal.hide();
              setSummaryError('');
            }}
            title="Add to Summary"
            size="lg"
            onSubmit={handleSubmitSummary}
            submitting={summarySubmitting}
            submitLabel="Add to Summary"
            submitDisabled={summarySubmitting || !selectedLineIds.length || !headerType}
          >
            {summaryError && <div className="alert alert-danger py-2 small">{summaryError}</div>}

            <div className="mb-3">
              <div className="fw-medium mb-2">Selected Items</div>
              {selectedLineItems.length ? (
                <ul className="mb-0">
                  {selectedLineItems.map((item) => (
                    <li key={item.id}>
                      <span className="fw-semibold">
                        {item.item_name || `Line ${item.line_no || '—'}`}
                      </span>
                      <span className="text-muted">
                        {' '}
                        — {item.item_type_display || item.project_work_name || '—'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <small className="text-muted">No line items selected.</small>
              )}
            </div>

            <Form.Group>
              <Form.Label className="fw-medium">Header Type</Form.Label>
              <UniversalSearchableDropdown
                options={headerTypeOptions}
                value={headerType}
                onChange={(e) => setHeaderType(readEventValue(e))}
                placeholder="Select header type"
                name="header_type"
                icon="solar:clipboard-text-broken"
                isInvalid={Boolean(summaryError && !headerType)}
                renderInPortal
                hidePlaceholderOption
              />
            </Form.Group>
          </AppModal>

          <AdjustQuantitiesModal
            show={adjustQtyModal.open}
            onHide={adjustQtyModal.hide}
            lineItems={lineItems}
            onSave={(payload) => handleAdjustQuantities(payload, reload)}
            saving={adjustingQty}
          />

          <QuantityAdjustmentHistoryModal
            show={adjustHistoryModal.open}
            onHide={adjustHistoryModal.hide}
            fetchData={fetchQuantityAdjustments}
          />

          <RaiseLineItemsForPoModal
            show={raiseForPoModal.open}
            onHide={raiseForPoModal.hide}
            onSave={(modalPayload) => handleRaiseLineItemsForPo(modalPayload, record, reload)}
            requisition={record}
            selectedLineCount={selectedLineIds.length}
            submitting={raisingForPo}
            error={raiseForPoError}
          />
        </>
      )}
    />
  );
}
