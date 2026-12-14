'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardBody, CardHeader, Badge } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { guideAnchor } from '@/guidance/anchor';
import CrudFormModal from '../form/CrudFormModal';
import zodResolver from '../../utils/zodResolver';
import { handleFormError } from '../../utils/handleFormError';
import { useModal } from '../../hooks/useModalView';
import RHFLineItemsGrid from './RHFLineItemsGrid';
import DocumentTotalsCard from './DocumentTotalsCard';

/**
 * Standard Architecture D Document Lines Section (`CrudDocumentLinesSection`).
 *
 * Designed for `[id]` detail pages and document tabs, supporting BOTH:
 * - `mode="modal"` (default): read-only `TableView` + Add/Edit line via declarative
 *   `formConfig` (`CrudFormModal`) or explicit `LineModal`/`CreateModal`/`EditModal`
 *   + Delete confirmation (`ActionConfirmModal`).
 * - `mode="inline"`: live inline `RHFLineItemsGrid` with Save / Discard toolbar and
 *   automatic row-indexed server error mapping (`handleFormError`), automatically
 *   falling back to clean read-only `TableView` when `readOnly` is true.
 *
 * Optionally renders an integrated `DocumentTotalsCard` underneath the lines.
 */
export default function CrudDocumentLinesSection({
  mode = 'modal',
  title = 'Line Items',
  titleIcon = 'solar:list-check-broken',
  lines = [],
  columns = [],
  gridColumns = null,
  actions: propActions = null,
  extraRowActions = null,
  can = null,
  readOnly = false,
  canAdd = true,
  canEdit = true,
  canDelete = true,
  addLabel = 'Add Line',
  saveLabel = 'Save Lines',
  emptyText = 'No line items found.',
  loading = false,
  submitting: propSubmitting = false,
  showSerial = true,
  footerCells = null,
  headerActions = null,

  // Modal mode props
  formConfig = null,
  LineModal = null,
  CreateModal = null,
  EditModal = null,
  modalProps = null,
  onAddLine = null,
  onEditLine = null,
  onDeleteLine = null,
  deleteConfirmTitle = 'Delete Line Item',
  deleteConfirmMessage = 'Are you sure you want to remove this line item?',
  getLineLabel = (row) => row?.item_name || row?.name || row?.description || `#${row?.id ?? ''}`,

  // Inline mode props
  form: externalForm = null,
  fieldName = 'lines',
  schema = null,
  emptyRow = {},
  gridMode = 'editable',
  pickField = 'selected',
  minRows = 0,
  maxRows = Infinity,
  allowDuplicate = false,
  onSaveLines = null,
  onDiscard = null,

  // Totals card integration
  showTotals = false,
  totalsMode = 'commercial',
  totals = null,
  totalsProps = null,

  guideId,
  className = '',
}) {
  const isInlineEditable = mode === 'inline' && !readOnly;

  // Modal state (modal mode)
  const createModal = useModal();
  const editModal = useModal();
  const deleteModal = useModal();
  const [editingLine, setEditingLine] = useState(null);
  const [deletingLine, setDeletingLine] = useState(null);
  const [busy, setBusy] = useState(false);

  // Self-managed RHF form for inline mode when no external form is passed
  const internalForm = useForm({
    resolver: schema ? zodResolver(schema) : undefined,
    defaultValues: { [fieldName]: Array.isArray(lines) ? lines : [] },
  });
  const activeForm = externalForm || internalForm;

  // Sync external `lines` prop into self-managed inline form when parent refetches
  const lastLinesRef = useRef(lines);
  useEffect(() => {
    if (!isInlineEditable || externalForm) return;
    if (lastLinesRef.current !== lines) {
      lastLinesRef.current = lines;
      internalForm.reset({ [fieldName]: Array.isArray(lines) ? lines : [] });
    }
  }, [isInlineEditable, externalForm, lines, fieldName, internalForm]);

  const watchedInlineLines = useWatch({
    control: activeForm.control,
    name: fieldName,
  });

  const liveLines = isInlineEditable
    ? Array.isArray(watchedInlineLines)
      ? watchedInlineLines
      : []
    : Array.isArray(lines)
    ? lines
    : [];

  const isSubmitting = Boolean(propSubmitting || busy);

  // Modal mode handlers
  const handleCreateSubmit = async (payload, formArg) => {
    if (typeof onAddLine !== 'function') return;
    setBusy(true);
    try {
      await onAddLine(payload, formArg);
      createModal.hide();
    } catch (err) {
      handleFormError(err, formArg, 'Failed to add line item.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditSubmit = async (payload, formArg) => {
    if (typeof onEditLine !== 'function') return;
    setBusy(true);
    try {
      await onEditLine(editingLine, payload, formArg);
      editModal.hide();
      setEditingLine(null);
    } catch (err) {
      handleFormError(err, formArg, 'Failed to update line item.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingLine || typeof onDeleteLine !== 'function') return;
    setBusy(true);
    try {
      await onDeleteLine(deletingLine);
      deleteModal.hide();
      setDeletingLine(null);
    } catch (err) {
      handleFormError(err, null, 'Failed to delete line item.');
    } finally {
      setBusy(false);
    }
  };

  // Inline save handler
  const handleInlineSave = activeForm.handleSubmit(async (values) => {
    if (typeof onSaveLines !== 'function') return;
    setBusy(true);
    try {
      await onSaveLines(values[fieldName] || [], activeForm);
    } catch (err) {
      handleFormError(err, activeForm, 'Failed to save line items.');
    } finally {
      setBusy(false);
    }
  });

  const handleInlineDiscard = () => {
    activeForm.reset({ [fieldName]: Array.isArray(lines) ? lines : [] });
    onDiscard?.();
  };

  const ResolvedCreateModal = CreateModal || LineModal;
  const ResolvedEditModal = EditModal || LineModal;
  const hasAddCapability = Boolean(
    !readOnly && canAdd && (ResolvedCreateModal || formConfig || onAddLine)
  );
  const hasEditCapability = Boolean(
    !readOnly && canEdit && (ResolvedEditModal || formConfig || onEditLine)
  );
  const hasDeleteCapability = Boolean(!readOnly && canDelete && onDeleteLine);

  const openEditModal = (row) => {
    setEditingLine(row);
    editModal.show();
  };

  const openDeleteModal = (row) => {
    setDeletingLine(row);
    deleteModal.show();
  };

  const tableActions = useMemo(() => {
    if (Array.isArray(propActions)) return propActions;
    const list = [];
    if (!readOnly && hasEditCapability) {
      list.push({
        key: 'edit',
        label: 'Edit Line',
        title: 'Edit Line',
        onClick: openEditModal,
      });
    }
    if (!readOnly && hasDeleteCapability) {
      list.push({
        key: 'delete',
        label: 'Delete Line',
        title: 'Delete Line',
        onClick: openDeleteModal,
      });
    }
    if (Array.isArray(extraRowActions) && extraRowActions.length > 0) {
      list.push(...extraRowActions);
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propActions, extraRowActions, readOnly, hasEditCapability, hasDeleteCapability]);

  const effectiveGridColumns = gridColumns || columns;

  return (
    <Card className={`border-0 shadow-sm mb-3 ${className}`.trim()} {...guideAnchor(guideId)}>
      <CardHeader className="py-2 border-bottom bg-transparent d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <div className="d-flex align-items-center gap-2 min-w-0">
          {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary flex-shrink-0" />}
          <span className="fw-semibold text-body-emphasis fs-14">{title}</span>
          <Badge
            bg="primary"
            className="badge-soft-primary border border-primary border-opacity-25 fs-12 fw-normal"
          >
            {liveLines.length} {liveLines.length === 1 ? 'line' : 'lines'}
          </Badge>
          {isInlineEditable && activeForm.formState.isDirty && (
            <Badge
              bg="warning"
              className="badge-soft-warning border border-warning border-opacity-25 fs-11 fw-normal"
            >
              Unsaved changes
            </Badge>
          )}
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          {headerActions}

          {mode === 'modal' && hasAddCapability && (
            <AppButton
              type="button"
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={createModal.show}
              disabled={isSubmitting}
            >
              {addLabel}
            </AppButton>
          )}

          {isInlineEditable && typeof onSaveLines === 'function' && (
            <>
              <AppButton
                type="button"
                variant="soft-secondary"
                size="sm"
                onClick={handleInlineDiscard}
                disabled={isSubmitting || !activeForm.formState.isDirty}
              >
                Discard
              </AppButton>
              <AppButton
                type="button"
                variant="primary"
                size="sm"
                icon="solar:diskette-broken"
                loading={isSubmitting}
                disabled={isSubmitting}
                onClick={handleInlineSave}
              >
                {saveLabel}
              </AppButton>
            </>
          )}
        </div>
      </CardHeader>

      <CardBody className="p-2 p-sm-3">
        {isInlineEditable ? (
          <RHFLineItemsGrid
            control={activeForm.control}
            setValue={activeForm.setValue}
            name={fieldName}
            mode={gridMode}
            pickField={pickField}
            columns={effectiveGridColumns}
            emptyRow={emptyRow}
            addLabel={addLabel}
            emptyText={emptyText}
            minRows={minRows}
            maxRows={maxRows}
            allowAdd={canAdd && gridMode !== 'pick'}
            allowRemove={canDelete && gridMode !== 'pick'}
            allowDuplicate={allowDuplicate}
            showIndex={showSerial}
            disabled={isSubmitting}
          />
        ) : (
          <TableView
            data={liveLines}
            columns={columns}
            actions={tableActions}
            can={can}
            onEdit={hasEditCapability ? openEditModal : null}
            onDelete={hasDeleteCapability ? openDeleteModal : null}
            loading={loading}
            emptyText={emptyText}
            showSerial={showSerial}
            footerCells={footerCells}
            isNavigation={false}
          />
        )}

        {(showTotals || totals || (totalsProps && liveLines.length > 0)) && (
          <div className="mt-3">
            <DocumentTotalsCard
              compact
              mode={totalsMode}
              totals={totals}
              lines={totals ? null : liveLines}
              {...(totalsProps || {})}
            />
          </div>
        )}
      </CardBody>

      {/* Modal Mode: Create Line */}
      {mode === 'modal' && hasAddCapability && (
        ResolvedCreateModal ? (
          <ResolvedCreateModal
            show={createModal.open}
            onHide={createModal.hide}
            mode="create"
            onSubmit={handleCreateSubmit}
            submitting={isSubmitting}
            {...(modalProps || {})}
          />
        ) : formConfig ? (
          <CrudFormModal
            show={createModal.open}
            onHide={createModal.hide}
            formConfig={formConfig}
            title={addLabel}
            submitLabel={addLabel}
            onSubmit={handleCreateSubmit}
            submitting={isSubmitting}
          />
        ) : null
      )}

      {/* Modal Mode: Edit Line */}
      {mode === 'modal' && hasEditCapability && (
        ResolvedEditModal ? (
          <ResolvedEditModal
            show={editModal.open}
            onHide={() => {
              editModal.hide();
              setEditingLine(null);
            }}
            mode="edit"
            record={editingLine}
            line={editingLine}
            onSubmit={handleEditSubmit}
            submitting={isSubmitting}
            {...(modalProps || {})}
          />
        ) : formConfig ? (
          <CrudFormModal
            show={editModal.open}
            onHide={() => {
              editModal.hide();
              setEditingLine(null);
            }}
            formConfig={formConfig}
            record={editingLine}
            isEdit={true}
            title="Edit Line Item"
            submitLabel="Save Changes"
            onSubmit={handleEditSubmit}
            submitting={isSubmitting}
          />
        ) : null
      )}

      {/* Modal Mode: Delete Line Confirmation */}
      {mode === 'modal' && hasDeleteCapability && (
        <ActionConfirmModal
          show={deleteModal.open}
          onHide={() => {
            deleteModal.hide();
            setDeletingLine(null);
          }}
          onConfirm={handleConfirmDelete}
          variant="danger"
          title={deleteConfirmTitle}
          actionName="Delete"
          message={deleteConfirmMessage}
          itemName={deletingLine ? getLineLabel(deletingLine) : ''}
          submitting={isSubmitting}
        />
      )}
    </Card>
  );
}
