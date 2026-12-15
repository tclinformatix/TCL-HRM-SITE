import React, { useMemo } from 'react';
import { Form } from 'react-bootstrap';
import { defineColumn } from '@/core';
import { fmt } from '../../../voucher-management/utils/helper';
import { VoucherLineDropdown, SubsidiaryDropdown } from '../component/LineRow';

export const useJournalLinesTableConfig = ({
  effectiveCompanyId,
  coaEntityId = null,
  isDraft = false,
  editingLineId = null,
  editingData = null,
  newLine,
  lineOp = {},
  adding = false,
  canRenderEditLines = false,
  canRenderDeleteLines = false,
  canShowLineActions = false,
  isEditingLine,
  lineFormData,
  updateLineFormData,
  handleLineKeyDown,
  onStartEdit,
  onRequestDelete,
  onSaveLine,
  onCancelEdit,
  onAddLine,
} = {}) => {
  const lineColumns = useMemo(
    () => [
      defineColumn({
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
              coaEntityId={coaEntityId}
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
      }),
      defineColumn({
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
              coaEntityId={coaEntityId}
              type="cost_center"
              value={data?.cost_center || ''}
              onChange={(event) =>
                updateLineFormData(line, 'cost_center', event.target.value || '')
              }
              placeholder="-- Cost Center"
              name={`cost-center-${line.id}`}
              required
              initialLabel={line.__isNew ? '' : line.cost_center_name}
            />
          );
        },
      }),
      defineColumn({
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
      }),
      defineColumn({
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
      }),
      ...['debit', 'credit'].map((field) =>
        defineColumn({
          key: field,
          label: field === 'debit' ? 'Debit' : 'Credit',
          align: 'end',
          width: 120,
          render: (_, line) => {
            if (!isEditingLine(line)) {
              return (
                <span
                  className={`${
                    field === 'debit' ? 'text-success' : 'text-danger'
                  } fw-medium font-monospace`}
                >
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
        })
      ),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effectiveCompanyId, editingData, editingLineId, coaEntityId, newLine]
  );

  const lineActions = useMemo(() => {
    if (!canShowLineActions) return [];
    return [
      {
        key: 'edit',
        visible: canRenderEditLines,
        visibleWhen: (line) => !line.__isNew && editingLineId !== line.id,
        disabled: !isDraft || editingLineId !== null,
        onClick: onStartEdit,
      },
      {
        key: 'delete',
        visible: canRenderDeleteLines,
        visibleWhen: (line) => !line.__isNew && editingLineId !== line.id,
        disabled: !isDraft || editingLineId !== null,
        loading: (line) => lineOp.deleting === line.id,
        onClick: onRequestDelete,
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
        onClick: onSaveLine,
      },
      {
        key: 'cancel',
        label: 'Cancel',
        title: 'Cancel Editing',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visibleWhen: (line) => !line.__isNew && editingLineId === line.id,
        onClick: onCancelEdit,
      },
      {
        key: 'add',
        label: 'Add Line',
        title: 'Add Line',
        icon: 'material-symbols:add-2',
        variant: 'soft-success',
        visibleWhen: (line) => line.__isNew,
        disabled: !newLine?.account || !newLine?.cost_center,
        loading: adding,
        onClick: onAddLine,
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
    adding,
    newLine,
  ]);

  return { lineColumns, lineActions };
};

export default useJournalLinesTableConfig;
