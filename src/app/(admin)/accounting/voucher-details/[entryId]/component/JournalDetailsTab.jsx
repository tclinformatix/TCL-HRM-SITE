'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton as Button,
  DocumentTotalsCard,
  IconifyIcon,
  SmartTableSection,
  addMoney,
  subMoney,
  sumMoney,
} from '@/core';
import BulkUploadModal from '@/components/ui/BulkUploadModal';
import { voucherApi, voucherLineApi } from '../../../voucher-management/utils/voucherApi';
import { fmt } from '../../../voucher-management/utils/helper';
import { triggerBlobDownload } from '../../../_shared/accountingApiUtils';
import EntryInfoSection from './EntryInfoSection';
import VoucherAttachmentsSection from './VoucherAttachmentsSection';
import { VoucherLineDropdown, SubsidiaryDropdown } from './LineRow';

const EMPTY_LINE = {
  account: '',
  cost_center: '',
  subsidiary_entity: '',
  description: '',
  debit: '0.00',
  credit: '0.00',
};

const JournalDetailsTab = ({
  entry,
  can = {},
  entryId,
  compId = null,
  reload,
  showAlert,
  editingEntry = false,
  setEditingEntry,
  setSavingEntry,
  entryFormId,
  onBalancedChange,
}) => {
  const [workflowRole, setWorkflowRole] = useState(null);
  const [posting, setPosting] = useState(false);

  // ── Line editing ───────────────────────────────────────────────────────
  const [newLine, setNewLine] = useState(EMPTY_LINE);
  const [editingLineId, setEditingLineId] = useState(null);
  const [editingData, setEditingData] = useState(null);
  const [lineSearch, setLineSearch] = useState('');

  // ── Loading ────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState({
    adding: false,
    downloadTemplate: false,
    bulkUpload: false,
  });
  const [lineOp, setLineOp] = useState({
    saving: null,
    deleting: null,
  });

  // ── Modal state ────────────────────────────────────────────────────────
  const [lineToDelete, setLineToDelete] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);

  const setLoad = (key, val) => setLoading((p) => ({ ...p, [key]: val }));

  const effectiveCompanyId = compId || entry?.company || null;

  useEffect(() => {
    if (!effectiveCompanyId) return;
    let cancelled = false;
    voucherApi
      .getWorkflowRole(effectiveCompanyId)
      .then((role) => {
        if (!cancelled) setWorkflowRole(role);
      })
      .catch(() => {
        if (!cancelled) setWorkflowRole(null);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveCompanyId]);

  const handleDownloadTemplate = async () => {
    if (!entryId) return;
    setLoad('downloadTemplate', true);
    try {
      const blob = await voucherLineApi.downloadTemplate(entryId);
      triggerBlobDownload(blob, `journal_line_template_${entryId}.xlsx`);
      showAlert('Template downloaded successfully', 'success');
    } catch (err) {
      showAlert(err.message || 'Failed to download template', 'danger');
    } finally {
      setLoad('downloadTemplate', false);
    }
  };

  const handleBulkUpload = async (file) => {
    if (!file) {
      showAlert('Please select a file first', 'warning');
      return;
    }

    setLoad('bulkUpload', true);
    try {
      const formData = new FormData();
      formData.append('journal_entry_id', entryId);
      formData.append('file', file);

      await voucherLineApi.bulkUpload(formData);

      showAlert('Voucher lines uploaded successfully', 'success');
      setShowBulkModal(false);
      await reload?.();
    } catch (err) {
      showAlert(err.message || 'Failed to upload voucher lines', 'danger');
    } finally {
      setLoad('bulkUpload', false);
    }
  };

  const handlePostVoucher = useCallback(async () => {
    setPosting(true);
    try {
      const result = await voucherApi.postJournal(entryId);
      showAlert(result?.message || 'Voucher posted.', 'success');
      await reload?.();
    } catch (err) {
      showAlert(err.message || 'Failed to post the voucher', 'danger');
    } finally {
      setPosting(false);
    }
  }, [entryId, showAlert, reload]);

  // ── Line CRUD ──────────────────────────────────────────────────────────
  const startEdit = (line) => {
    if (!can.update) {
      showAlert('You do not have permission to edit voucher lines.', 'danger');
      return;
    }

    setEditingLineId(line.id);
    setEditingData({
      account: String(line.account ?? ''),
      cost_center: String(line.cost_center ?? ''),
      subsidiary_entity: String(line.subsidiary_entity ?? ''),
      description: line.description || '',
      debit: line.debit,
      credit: line.credit,
    });
  };

  const cancelEdit = () => {
    setEditingLineId(null);
    setEditingData(null);
  };

  const handleAddLine = async () => {
    if (!can.create) {
      showAlert('You do not have permission to add voucher lines.', 'danger');
      return;
    }

    setLoad('adding', true);
    try {
      await voucherLineApi.create({
        entry_id: entryId,
        account_id: newLine.account,
        cost_center_id: newLine.cost_center,
        subsidiary_entity_id: newLine.subsidiary_entity || null,
        description: newLine.description || '',
        debit: newLine.debit,
        credit: newLine.credit,
      });
      showAlert('Line added successfully', 'success');
      setNewLine(EMPTY_LINE);
      await reload?.();
    } catch (err) {
      showAlert(err.message || 'Failed to add line', 'danger');
    } finally {
      setLoad('adding', false);
    }
  };

  const handleSaveLine = async (line) => {
    if (!can.update) {
      showAlert('You do not have permission to edit voucher lines.', 'danger');
      return;
    }

    const d = {
      ...editingData,
      debit: editingData.debit || '0',
      credit: editingData.credit || '0',
    };
    if (Number(d.debit) === 0 && Number(d.credit) === 0) {
      showAlert('Either Debit or Credit must be greater than zero', 'warning');
      return;
    }
    setLineOp((p) => ({ ...p, saving: line.id }));
    try {
      await voucherLineApi.update(line.id, {
        account_id: d.account,
        cost_center_id: d.cost_center,
        subsidiary_entity_id: d.subsidiary_entity || null,
        description: d.description || '',
        debit: d.debit,
        credit: d.credit,
      });
      showAlert('Line updated successfully', 'success');
      cancelEdit();
      await reload?.();
    } catch (err) {
      showAlert(err.message || 'Failed to update line', 'danger');
    } finally {
      setLineOp((p) => ({ ...p, saving: null }));
    }
  };

  const handleDeleteLine = async () => {
    if (!can.delete) {
      showAlert('You do not have permission to delete voucher lines.', 'danger');
      return;
    }

    setLineOp((p) => ({ ...p, deleting: lineToDelete.id }));
    try {
      await voucherLineApi.delete(lineToDelete.id);
      showAlert('Line deleted successfully', 'success');
      cancelEdit();
      await reload?.();
    } catch (err) {
      showAlert(err.message || 'Failed to delete line', 'danger');
    } finally {
      setLineOp((p) => ({ ...p, deleting: null }));
      setLineToDelete(null);
    }
  };

  // ── Derived values (exact fixed-point double-entry totals) ─────────────
  const filteredLines = useMemo(() => {
    const lines = Array.isArray(entry?.lines) ? entry.lines : [];
    const q = lineSearch.toLowerCase().trim();
    if (!q) return lines;
    return lines.filter(
      (l) =>
        l.account_name?.toLowerCase().includes(q) ||
        l.cost_center_name?.toLowerCase().includes(q) ||
        l.subsidiary_name?.toLowerCase().includes(q) ||
        l.description?.toLowerCase().includes(q)
    );
  }, [entry?.lines, lineSearch]);

  const totals = useMemo(() => {
    const existingLines = Array.isArray(entry?.lines) ? entry.lines : [];
    const baseDebit = sumMoney(existingLines, 2, (l) =>
      editingLineId === l.id && editingData ? editingData.debit || 0 : l.debit || 0
    );
    const baseCredit = sumMoney(existingLines, 2, (l) =>
      editingLineId === l.id && editingData ? editingData.credit || 0 : l.credit || 0
    );
    return {
      debit: addMoney(baseDebit, newLine.debit || 0, 2),
      credit: addMoney(baseCredit, newLine.credit || 0, 2),
    };
  }, [entry?.lines, editingLineId, editingData, newLine]);

  const isBalanced = Math.abs(subMoney(totals.debit, totals.credit, 2)) < 0.005;

  useEffect(() => {
    onBalancedChange?.(isBalanced);
  }, [isBalanced, onBalancedChange]);

  const isDraft = entry?.status === 'DRAFT';
  const isAwaitingPosting = ['SUBMITTED', 'RESUBMITTED'].includes(
    String(entry?.status || '').toUpperCase()
  );
  const hasSignatoryChain = Object.keys(entry?.signatory_details || {}).length > 0;
  const canPostDirectly = isAwaitingPosting && !hasSignatoryChain && workflowRole?.can_post;
  const canCreateLines = can.create && isDraft;
  const canRenderEditLines = can.update;
  const canRenderDeleteLines = can.delete;
  const canShowLineActions = canCreateLines || canRenderEditLines || canRenderDeleteLines;

  const lineTableData = useMemo(
    () => [
      ...filteredLines,
      ...(canCreateLines
        ? [
            {
              id: '__new_voucher_line__',
              __isNew: true,
            },
          ]
        : []),
    ],
    [filteredLines, canCreateLines]
  );

  const lineFormData = (line) => (line.__isNew ? newLine : editingData);
  const isEditingLine = (line) => line.__isNew || editingLineId === line.id;
  const updateLineFormData = (line, field, value) => {
    if (line.__isNew) {
      setNewLine((previous) => ({ ...previous, [field]: value }));
    } else {
      setEditingData((previous) => ({ ...previous, [field]: value }));
    }
  };

  const handleLineKeyDown = (event, line) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const data = lineFormData(line);
    if (!data?.account || !data?.cost_center) return;
    if (line.__isNew) {
      handleAddLine();
    } else {
      handleSaveLine(line);
    }
  };

  const lineColumns = useMemo(
    () => [
      {
        key: 'account_name',
        label: 'Account',
        width: 220,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return (
              <div>
                <div className="fw-medium">{line.account_name}</div>
                <code className="text-primary small">Code: {line.account_code}</code>
              </div>
            );
          }
          const data = lineFormData(line);
          return (
            <VoucherLineDropdown
              compId={effectiveCompanyId}
              coaEntityId={entry?.coa_entity_id ?? null}
              type="account"
              value={data?.account || ''}
              onChange={(event) => updateLineFormData(line, 'account', event.target.value || '')}
              placeholder="-- Account"
              name={`account-${line.id}`}
              required
              initialLabel={line.__isNew ? '' : line.account_name}
            />
          );
        },
      },
      {
        key: 'cost_center_name',
        label: 'Cost Center',
        width: 190,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return <span className="text-muted small">{line.cost_center_name || '—'}</span>;
          }
          const data = lineFormData(line);
          return (
            <VoucherLineDropdown
              compId={effectiveCompanyId}
              coaEntityId={entry?.coa_entity_id ?? null}
              type="cost_center"
              value={data?.cost_center || ''}
              onChange={(event) => updateLineFormData(line, 'cost_center', event.target.value || '')}
              placeholder="-- Cost Center"
              name={`cost-center-${line.id}`}
              required
              initialLabel={line.__isNew ? '' : line.cost_center_name}
            />
          );
        },
      },
      {
        key: 'subsidiary_name',
        label: 'Subsidiary / Party',
        width: 190,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return line.subsidiary_name ? (
              <div>
                <div className="fw-medium small">{line.subsidiary_name}</div>
                {line.subsidiary_code && (
                  <code className="text-info small">{line.subsidiary_code}</code>
                )}
              </div>
            ) : (
              <span className="text-muted small">—</span>
            );
          }
          const data = lineFormData(line);
          return (
            <SubsidiaryDropdown
              compId={effectiveCompanyId}
              value={data?.subsidiary_entity || ''}
              onChange={(event) =>
                updateLineFormData(line, 'subsidiary_entity', event.target.value || '')
              }
              initialLabel={line.__isNew ? '' : line.subsidiary_name}
            />
          );
        },
      },
      {
        key: 'description',
        label: 'Description',
        whiteSpace: 'normal',
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return <span className="text-muted small">{line.description || '—'}</span>;
          }
          const data = lineFormData(line);
          return (
            <Form.Control
              size="sm"
              value={data?.description || ''}
              onChange={(event) => updateLineFormData(line, 'description', event.target.value)}
              onKeyDown={(event) => handleLineKeyDown(event, line)}
              placeholder="Description"
            />
          );
        },
      },
      ...['debit', 'credit'].map((field) => ({
        key: field,
        label: field === 'debit' ? 'Debit' : 'Credit',
        align: 'end',
        width: 120,
        render: (_, line) => {
          if (!isEditingLine(line)) {
            return (
              <span className={`${field === 'debit' ? 'text-success' : 'text-danger'} fw-medium font-monospace`}>
                {fmt(line[field])}
              </span>
            );
          }
          const data = lineFormData(line);
          return (
            <Form.Control
              size="sm"
              type="number"
              min="0"
              step="0.01"
              value={data?.[field] || '0'}
              onChange={(event) => updateLineFormData(line, field, event.target.value || '0')}
              onKeyDown={(event) => handleLineKeyDown(event, line)}
              onWheel={(event) => event.currentTarget.blur()}
              className="text-end font-monospace"
            />
          );
        },
      })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effectiveCompanyId, editingData, editingLineId, entry?.coa_entity_id, newLine]
  );

  const lineActions = useMemo(() => {
    if (!canShowLineActions) return [];
    return [
      {
        key: 'edit',
        visible: canRenderEditLines,
        visibleWhen: (line) => !line.__isNew && editingLineId !== line.id,
        disabled: !isDraft || editingLineId !== null,
        onClick: startEdit,
      },
      {
        key: 'delete',
        visible: canRenderDeleteLines,
        visibleWhen: (line) => !line.__isNew && editingLineId !== line.id,
        disabled: !isDraft || editingLineId !== null,
        loading: (line) => lineOp.deleting === line.id,
        onClick: (line) => {
          setLineToDelete(line);
        },
      },
      {
        key: 'save',
        label: 'Save Changes',
        title: 'Save Changes',
        icon: 'solar:check-circle-broken',
        variant: 'soft-primary',
        visibleWhen: (line) => !line.__isNew && editingLineId === line.id,
        disabled: (line) => {
          const data = lineFormData(line);
          return !data?.account || !data?.cost_center;
        },
        loading: (line) => lineOp.saving === line.id,
        onClick: handleSaveLine,
      },
      {
        key: 'cancel',
        label: 'Cancel',
        title: 'Cancel Editing',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visibleWhen: (line) => !line.__isNew && editingLineId === line.id,
        onClick: cancelEdit,
      },
      {
        key: 'add',
        label: 'Add Line',
        title: 'Add Line',
        icon: 'material-symbols:add-2',
        variant: 'soft-success',
        visibleWhen: (line) => line.__isNew,
        disabled: !newLine.account || !newLine.cost_center,
        loading: loading.adding,
        onClick: handleAddLine,
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    canRenderDeleteLines,
    canRenderEditLines,
    canShowLineActions,
    editingData,
    editingLineId,
    isDraft,
    lineOp.deleting,
    lineOp.saving,
    loading.adding,
    newLine,
  ]);

  const lineFooterCells = useMemo(
    () => [
      {
        content: <span className="fw-bold text-muted">Totals</span>,
        colSpan: 5,
        align: 'end',
        className: 'bg-light-subtle',
      },
      {
        content: <span className="fw-bold text-success font-monospace">{fmt(totals.debit)}</span>,
        align: 'end',
        className: 'bg-light-subtle',
      },
      {
        content: <span className="fw-bold text-danger font-monospace">{fmt(totals.credit)}</span>,
        align: 'end',
        className: 'bg-light-subtle',
      },
      ...(canShowLineActions
        ? [
            {
              content: null,
              className: 'bg-light-subtle',
            },
          ]
        : []),
    ],
    [canShowLineActions, totals.credit, totals.debit]
  );

  if (!entry) return null;

  return (
    <>
      <Row className="g-3 mb-3">
        {/* ── Nobody to approve this one ───────────────────────── */}
        {canPostDirectly && (
          <Col xs={12}>
            <div className="bg-info bg-opacity-10 text-info p-3 rounded d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div className="d-flex align-items-center">
                <IconifyIcon
                  icon="solar:shield-check-broken"
                  className="me-2 fs-18 flex-shrink-0"
                />
                <span>
                  This voucher is submitted and no signatory chain is configured for vouchers in
                  this company, so there is nobody to approve it. It contributes nothing to any
                  balance until it is posted.
                </span>
              </div>
              <Button variant="info" size="sm" onClick={handlePostVoucher} disabled={posting}>
                {posting ? 'Posting…' : 'Post Voucher'}
              </Button>
            </div>
          </Col>
        )}

        {/* ── Voucher Information ──────────────────────────────── */}
        <Col xs={12}>
          <EntryInfoSection
            entry={entry}
            isEditing={editingEntry}
            setIsEditing={setEditingEntry}
            onSubmittingChange={setSavingEntry}
            formId={entryFormId}
            onSaved={reload}
            showAlert={showAlert}
            signatoryUiPermissions={{
              ...can,
              canAuditView: can.auditView,
              canResubmit: Boolean(entry?.can_resubmit),
            }}
            onSignatoryActionSuccess={reload}
          />
        </Col>

        {/* ── Voucher Lines ──────────────────────────────────── */}
        <Col xs={12}>
          <SmartTableSection
            data={lineTableData}
            columns={lineColumns}
            actions={lineActions}
            can={{
              update: canRenderEditLines,
              delete: canRenderDeleteLines,
            }}
            company={effectiveCompanyId || 'voucher'}
            label="Voucher Lines"
            titleIcon="solar:list-broken"
            recordCount={entry.lines?.length ?? 0}
            searchPlaceholder="Account, cost center, party, description…"
            searchText={lineSearch}
            onSearchChange={setLineSearch}
            showSerial
            bordered
            rowClassName={(line) =>
              line.__isNew ? 'table-light' : editingLineId === line.id ? 'table-warning' : ''
            }
            emptyText="No voucher lines found."
            footerCells={lineFooterCells}
            searchActions={
              can.bulkUpload && isDraft ? (
                <Button
                  variant="soft-primary"
                  size="sm"
                  onClick={() => setShowBulkModal(true)}
                  icon="solar:upload-broken"
                >
                  Bulk Upload
                </Button>
              ) : null
            }
          />
          <div className="mt-2">
            <DocumentTotalsCard
              mode="journal"
              compact
              totals={{ debit: totals.debit, credit: totals.credit }}
            />
          </div>
        </Col>

        {/* ── Supporting documents ───────────────────────────── */}
        <Col xs={12}>
          <VoucherAttachmentsSection
            entryId={entry.id}
            voucherStatus={entry.status}
            can={can}
            showAlert={showAlert}
          />
        </Col>
      </Row>

      {/* ── Delete line confirm modal ──────────────────────────────── */}
      {lineToDelete && (
        <ActionConfirmModal
          show
          onHide={() => setLineToDelete(null)}
          icon="solar:trash-bin-minimalistic-broken"
          actionName="Delete Line"
          variant="danger"
          message={`Delete Code #${lineToDelete.account_code} (${lineToDelete.account_name})? This cannot be undone.`}
          onConfirm={handleDeleteLine}
          submitting={lineOp.deleting === lineToDelete?.id}
        />
      )}

      {/* ── Bulk Upload Modal ────────────────────────────────────── */}
      <BulkUploadModal
        show={showBulkModal}
        onHide={() => setShowBulkModal(false)}
        title="Bulk Upload Voucher Lines"
        step1Description="Download the Excel template for this voucher, fill in the debit and credit lines, and then upload it here."
        onDownloadTemplate={handleDownloadTemplate}
        onUpload={handleBulkUpload}
        submitting={loading.bulkUpload}
        downloading={loading.downloadTemplate}
      />
    </>
  );
};

export default JournalDetailsTab;
