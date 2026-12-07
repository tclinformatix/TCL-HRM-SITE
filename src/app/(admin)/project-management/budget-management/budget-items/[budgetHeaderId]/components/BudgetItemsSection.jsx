'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  Collapse,
  Form,
  InputGroup,
  Spinner,
} from 'react-bootstrap';
import {
  AppButton,
  IconifyIcon,
  PaginationBar,
  UniversalSearchableDropdown,
  ActionConfirmModal,
  BulkActionsDropdown,
  BulkUploadModal,
  BulkJobHistoryModal,
  useModal,
  useFeaturePermissions,
  showToast,
  applyServerErrors,
} from '@/core';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { useBulkJobFocus } from '@/hooks/useBulkJobFocus';
import formatDateText from '@/utils/formatDateText';
import { formatNumber } from '@/utils/numberFormatter';
import {
  budgetLineApi,
  boqBudgetingLineBulkApi,
  parseGroupedBudgetLines,
  isBudgetLineEditBlocked,
} from '../../../utils/budgetApi';
import { BUDGET_ITEMS_CONFIG } from '../../config/module.config';
import BudgetBulkUploadSettings from '../../components/BudgetBulkUploadSettings';
import BudgetItemsTable from './BudgetItemsTable';
import BudgetItemModal from './BudgetItemModal';
import RecordConsumptionModal from './RecordConsumptionModal';

const formatCost = (value) =>
  formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export default function BudgetItemsSection({
  budgetHeaderId,
  budgetVersions = [],
  latestVersionId,
  headerStatus = '',
  companyId = '',
  onRefresh,
  remainingAmount = 0,
  onGrandTotalChange,
  selectedVersionId = '',
  onVersionChange,
}) {
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(BUDGET_ITEMS_CONFIG);

  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [collapsedSections, setCollapsedSections] = useState(new Set());

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Reset to page 1 when version changes
  useEffect(() => {
    setPage(1);
  }, [selectedVersionId]);

  // Static item-type labels (`?static=true`)
  const { data: staticUtils } = useQuery({
    queryKey: [BUDGET_ITEMS_CONFIG.queryKey, 'static-utils'],
    queryFn: () => budgetLineApi.getUtils({ static: 'true' }),
    staleTime: 5 * 60 * 1000,
  });
  const labelMap = staticUtils?.boq_item_types || {};

  // Paginated & grouped budget lines for this header + version
  const { data: rawLinesData, isLoading: tableLoading } = useQuery({
    queryKey: [
      BUDGET_ITEMS_CONFIG.queryKey,
      'by-header',
      budgetHeaderId,
      selectedVersionId,
      page,
      debouncedSearch,
    ],
    queryFn: () =>
      budgetLineApi.getByHeader({
        budgetHeaderId,
        versionId: selectedVersionId || undefined,
        page,
        search: debouncedSearch,
      }),
    enabled: Boolean(budgetHeaderId),
    placeholderData: keepPreviousData,
    staleTime: 20 * 1000,
  });

  const { sections, grandTotal, pageTotal, pagination } = useMemo(
    () => parseGroupedBudgetLines(rawLinesData),
    [rawLinesData]
  );

  useEffect(() => {
    if (!onGrandTotalChange || !rawLinesData) return;
    onGrandTotalChange({
      total_cost: Number(grandTotal?.total_cost || 0),
      total_quantity: Number(grandTotal?.total_quantity || 0),
      grand_total_before_vat_addition: Number(grandTotal?.grand_total_before_vat_addition || 0),
      grand_total_after_vat_addition: Number(grandTotal?.grand_total_after_vat_addition || 0),
    });
  }, [rawLinesData, grandTotal, onGrandTotalChange]);

  const invalidateLines = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [BUDGET_ITEMS_CONFIG.queryKey] });
  }, [queryClient]);

  const versionOptions = useMemo(
    () =>
      budgetVersions.map((v) => ({
        value: String(v.id),
        label: `Version ${v.version_no} (${formatDateText(v.created_at)})`,
      })),
    [budgetVersions]
  );

  const toggleSection = (key) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Modals
  const itemModal = useModal();
  const deleteModal = useModal();
  const historyModal = useModal();
  const recordHistory = useModal();
  const consumptionModal = useModal();
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();
  // Nexora AI deep-link (?bulk_job=<id>)
  const jobFocus = useBulkJobFocus();

  const [selected, setSelected] = useState(null);
  const [modalMode, setModalMode] = useState('create');
  const [submitting, setSubmitting] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(null);
  const [resetToken, setResetToken] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [loadingItemId, setLoadingItemId] = useState(null);
  const [canUpdateCheck, setCanUpdateCheck] = useState(null);
  const [recordingConsumption, setRecordingConsumption] = useState(false);
  const itemLoading = loadingItemId !== null;

  const [bulkMode, setBulkMode] = useState('');
  useEffect(() => {
    const status = String(headerStatus || '').toLowerCase();
    if (status === 'draft') setBulkMode('update');
    else if (status === 'approved') setBulkMode('revision');
    else setBulkMode('');
  }, [headerStatus]);

  const openCreateModal = useCallback(() => {
    setSelected(null);
    setModalMode('create');
    setCanUpdateCheck(null);
    setResetToken(0);
    itemModal.show();
  }, [itemModal]);

  const openEditModal = useCallback(
    async (row) => {
      setLoadingItemId(row.id);
      try {
        const check = await budgetLineApi.canUpdate(row.id);
        setCanUpdateCheck(check);
        if (!isBudgetLineEditBlocked(check)) {
          const full = await budgetLineApi.getById(row.id);
          setSelected(full);
        } else {
          setSelected(row);
        }
        setModalMode('edit');
        itemModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load item details.', 'danger');
      } finally {
        setLoadingItemId(null);
      }
    },
    [itemModal]
  );

  const closeItemModal = useCallback(() => {
    itemModal.hide();
    setSelected(null);
    setCanUpdateCheck(null);
    setResetToken(0);
  }, [itemModal]);

  const handleSave = useCallback(
    async (payload, meta = {}) => {
      const addNew = Boolean(meta?.addNew);
      setSubmitting(true);
      setSubmittingAction(addNew ? 'saveAndNew' : 'save');
      try {
        const versionPayload =
          latestVersionId != null ? { version_id: String(latestVersionId) } : {};
        if (modalMode === 'create') {
          await budgetLineApi.create({
            boq_budgeting_header: budgetHeaderId,
            consumption: 0,
            ...versionPayload,
            ...payload,
          });
          showToast('Budget item created successfully.', 'success');
        } else {
          await budgetLineApi.update(selected.id, { ...versionPayload, ...payload });
          showToast('Budget item updated successfully.', 'success');
        }
        if (addNew) {
          setResetToken((t) => t + 1);
        } else {
          closeItemModal();
        }
        invalidateLines();
      } catch (err) {
        if (!applyServerErrors(err, meta.form?.setError)) {
          showToast(err?.message || 'Failed to save budget item.', 'danger');
        }
      } finally {
        setSubmitting(false);
        setSubmittingAction(null);
      }
    },
    [modalMode, selected, budgetHeaderId, latestVersionId, closeItemModal, invalidateLines]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!selected?.id) return;
    setDeleting(true);
    try {
      await budgetLineApi.delete(selected.id);
      showToast('Budget item deleted successfully.', 'success');
      deleteModal.hide();
      setSelected(null);
      invalidateLines();
    } catch (err) {
      showToast(err?.message || 'Failed to delete budget item.', 'danger');
    } finally {
      setDeleting(false);
    }
  }, [selected, deleteModal, invalidateLines]);

  const handleRecordConsumption = useCallback(
    async (payload, form) => {
      if (!selected?.id) return;
      setRecordingConsumption(true);
      try {
        const res = await budgetLineApi.recordConsumption(selected.id, payload);
        showToast(
          res?.over_budget
            ? 'Consumption recorded (over budget).'
            : 'Consumption recorded successfully.',
          res?.over_budget ? 'warning' : 'success'
        );
        consumptionModal.hide();
        setSelected(null);
        invalidateLines();
      } catch (err) {
        if (!applyServerErrors(err, form?.setError)) {
          showToast(err?.message || 'Failed to record consumption.', 'danger');
        }
      } finally {
        setRecordingConsumption(false);
      }
    },
    [selected, consumptionModal, invalidateLines]
  );

  const isDraft = String(headerStatus || '').toLowerCase() === 'draft';

  const tableActions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: Boolean(can?.update && isDraft),
        onClick: openEditModal,
        disabled: itemLoading,
        loading: (r) => loadingItemId === r.id,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: Boolean(can?.delete && isDraft),
        onClick: (r) => {
          setSelected(r);
          deleteModal.show();
        },
      },
      {
        key: 'record-consumption',
        label: 'Record Consumption',
        icon: 'solar:cart-large-minimalistic-broken',
        variant: 'soft-primary',
        visible: Boolean(can?.update),
        onClick: (r) => {
          setSelected(r);
          consumptionModal.show();
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: Boolean(can?.auditView),
        onClick: (r) => {
          setSelected(r);
          recordHistory.show();
        },
      },
    ],
    [can, isDraft, openEditModal, itemLoading, loadingItemId, deleteModal, consumptionModal, recordHistory]
  );

  return (
    <>
      <Card className="mb-3">
        <CardHeader className="py-2 border-bottom">
          <div className="d-flex align-items-center justify-content-end flex-wrap gap-2">
            <div className="d-flex gap-2 align-items-center flex-wrap">
              {can?.create && isDraft && (
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={openCreateModal}
                  disabled={tableLoading}
                >
                  <IconifyIcon icon="solar:add-circle-broken" /> Add Budget Item
                </AppButton>
              )}
              <BulkActionsDropdown
                can={can}
                onUpload={bulkUploadModal.show}
                onHistory={bulkHistoryModal.show}
                disabled={!companyId}
              />
              <ModelHistoryButton
                show={Boolean(can?.auditViewModel)}
                onClick={historyModal.show}
              />
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-0">
          {/* Toolbar: Title + Version Selector + Search */}
          <div className="d-flex align-items-center justify-content-between px-3 py-2 gap-2 flex-wrap">
            <span className="d-flex align-items-center gap-2 fw-semibold text-dark">
              <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
              Budget Items
              <Badge bg="primary" className="bg-opacity-10 text-primary fs-12 fw-normal">
                {pagination.totalRecords} record{pagination.totalRecords !== 1 ? 's' : ''}
              </Badge>
            </span>

            <div className="d-flex align-items-center gap-2 flex-wrap">
              {versionOptions.length > 0 && (
                <div style={{ minWidth: 220 }}>
                  <UniversalSearchableDropdown
                    options={versionOptions}
                    value={selectedVersionId}
                    onChange={(e) => {
                      onVersionChange?.(e.target.value || '');
                      setSearchText('');
                    }}
                    placeholder="All Versions"
                    showIcon={false}
                  />
                </div>
              )}

              <InputGroup style={{ width: 280 }}>
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light"
                  placeholder="Search item type, item, category..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
                {searchText && (
                  <AppButton variant="outline-secondary" onClick={() => setSearchText('')}>
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </AppButton>
                )}
              </InputGroup>
            </div>
          </div>

          {tableLoading && (
            <div className="text-center py-4">
              <Spinner animation="border" size="sm" className="me-2" />
              <small className="text-muted">Loading...</small>
            </div>
          )}

          {!tableLoading && Object.keys(sections).length === 0 && !itemLoading && (
            <div className="text-center py-5 text-muted">
              <IconifyIcon
                icon="solar:clipboard-remove-broken"
                className="fs-2 mb-2 d-block mx-auto"
              />
              No budget items found. Add the first item.
            </div>
          )}

          {!tableLoading &&
            Object.entries(sections).map(([typeKey, typeData]) => {
              const itemCount = typeData.categories.reduce((a, c) => a + c.data.length, 0);
              const isCollapsed = collapsedSections.has(typeKey);
              return (
                <div key={typeKey} className="border-top">
                  <div
                    className="px-3 py-2 bg-light d-flex align-items-center gap-2"
                    onClick={() => toggleSection(typeKey)}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                  >
                    <IconifyIcon
                      icon={
                        isCollapsed ? 'solar:alt-arrow-right-bold' : 'solar:alt-arrow-down-bold'
                      }
                      className="text-muted"
                      style={{ fontSize: '0.85rem' }}
                    />
                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-muted" />
                    <span className="fw-semibold text-dark" style={{ fontSize: 13 }}>
                      {labelMap[typeKey] || typeKey}
                    </span>
                    <Badge
                      bg="secondary"
                      className="bg-opacity-10 text-secondary fw-normal"
                      style={{ fontSize: 11 }}
                    >
                      {itemCount} item{itemCount !== 1 ? 's' : ''}
                    </Badge>
                  </div>

                  <Collapse in={!isCollapsed}>
                    <div>
                      <BudgetItemsTable
                        categories={typeData.categories}
                        typeTotalCost={typeData.total_cost}
                        typeTotalQuantity={typeData.total_quantity}
                        actions={tableActions}
                      />
                    </div>
                  </Collapse>
                </div>
              );
            })}

          {!tableLoading && pageTotal && (
            <div
              className="border-top px-3 py-3 d-flex justify-content-end align-items-center gap-4 bg-light"
              style={{ fontSize: '0.8rem', letterSpacing: '0.06em' }}
            >
              <small className="text-uppercase text-muted fw-semibold">
                Page {pagination.currentPage} Total
              </small>
              <span className="text-muted">
                Quantity: <strong className="text-dark">{formatCost(pageTotal.total_quantity)}</strong>
              </span>
              <span className="text-muted">
                Cost: <strong className="text-primary">{formatCost(pageTotal.total_cost)}</strong>
              </span>
            </div>
          )}

          {!tableLoading && (
            <div className="px-2 px-sm-3 pb-3 pt-2 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-3 gap-sm-2">
              <small className="text-muted">
                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                <span className="fw-semibold text-dark">{pagination.totalPage}</span>
              </small>
              <PaginationBar info={pagination} onPage={setPage} />
            </div>
          )}
        </CardBody>
      </Card>

      <BudgetItemModal
        show={itemModal.open}
        mode={modalMode}
        record={selected}
        canUpdateCheck={canUpdateCheck}
        onHide={closeItemModal}
        onSave={handleSave}
        submitting={submitting}
        submittingAction={submittingAction}
        resetToken={resetToken}
        companyId={companyId}
        remainingAmount={remainingAmount}
      />

      <RecordConsumptionModal
        show={consumptionModal.open}
        item={selected}
        onHide={() => {
          consumptionModal.hide();
          setSelected(null);
        }}
        onSave={handleRecordConsumption}
        submitting={recordingConsumption}
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide();
          setSelected(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Budget Item"
        message={`Are you sure you want to delete "${selected?.boq_item?.name || 'this budget item'}"?`}
        confirmLabel="Delete"
        variant="danger"
        submitting={deleting}
      />

      <HistoryViewModal
        show={historyModal.open}
        fetchData={() => budgetLineApi.getModelHistory()}
        onHide={historyModal.hide}
      />

      <RecordHistoryModal
        show={recordHistory.open}
        fetchData={() => budgetLineApi.getHistory(selected?.id)}
        onHide={() => {
          recordHistory.hide();
          setSelected(null);
        }}
        modelName="Budget Item"
      />

      <BulkUploadModal
        show={bulkUploadModal.open}
        onHide={bulkUploadModal.hide}
        api={boqBudgetingLineBulkApi}
        company={companyId}
        title="Bulk Upload Budget Items"
        templateParams={{ budget_header_id: budgetHeaderId, mode: bulkMode }}
        settings={
          <BudgetBulkUploadSettings
            headerStatus={headerStatus}
            mode={bulkMode}
            onModeChange={setBulkMode}
          />
        }
        onCompleted={() => {
          invalidateLines();
          onRefresh?.();
        }}
      />

      <BulkJobHistoryModal
        show={bulkHistoryModal.open || Boolean(jobFocus.jobId)}
        onHide={() => {
          bulkHistoryModal.hide();
          jobFocus.clear();
        }}
        focusJobId={jobFocus.jobId}
        api={boqBudgetingLineBulkApi}
        company={companyId}
        title="Budget Item Bulk Upload History"
        onCompleted={() => {
          invalidateLines();
          onRefresh?.();
        }}
      />
    </>
  );
}
