'use client';

import React, { useCallback, useMemo } from 'react';
import { Alert, Badge, Form, Table } from 'react-bootstrap';
import { Controller, useFieldArray, useFormState, useWatch } from 'react-hook-form';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { formatAmount } from '@/utils/numberFormatter';
import { readEventValue } from '../../utils/handleFormError';
import { getArrayRootError, getRowFieldError } from './documentHelpers';

/**
 * Standard Architecture D Multi-Line Grid (`RHFLineItemsGrid`).
 *
 * Single source of truth for React Hook Form `useFieldArray` multi-line grids
 * across Inventory, Requisition, Procurement, Sales, Production, Accounting,
 * BOQ/Budget, and Construction documents.
 *
 * Supports two modes:
 * - `mode="editable"` (default): dynamic add / duplicate / remove rows with
 *   declarative cell types (`text`, `number`, `currency`, `quantity`, `percent`,
 *   `select`/`dropdown`, `date`, `checkbox`/`switch`, `computed`/`readonly`, or custom `render`).
 * - `mode="pick"`: pick-lines mode with Select All + per-row checkboxes,
 *   auto-disabled inputs on unpicked rows, and optional `maxField` remaining cap.
 *
 * Automatically surfaces cell-level (`lines.1.quantity`), row-level (`lines.1.root`),
 * and array-level (`lines.root`) validation errors from Zod or `applyServerErrors`.
 */
export default function RHFLineItemsGrid({
  control,
  setValue = null,
  name = 'lines',
  columns = [],
  mode = 'editable',
  pickField = 'selected',
  emptyRow = {},
  title = '',
  titleIcon = 'solar:list-check-broken',
  addLabel = 'Add Line',
  emptyText = 'No line items yet.',
  minRows = 0,
  maxRows = Infinity,
  allowAdd = mode !== 'pick',
  allowRemove = mode !== 'pick',
  allowDuplicate = false,
  showIndex = true,
  disabled = false,
  headerActions = null,
  renderFooter = null,
  footerCells = null,
  onRowAdded = null,
  onRowRemoved = null,
  className = '',
}) {
  const isPickMode = mode === 'pick';

  const { fields, append, remove, update } = useFieldArray({
    control,
    name,
    keyName: 'fieldKey',
  });

  const watchedRows = useWatch({ control, name });
  const rows = useMemo(
    () => (Array.isArray(watchedRows) ? watchedRows : []),
    [watchedRows]
  );

  const { errors } = useFormState({ control, name });
  const arrayRootError = getArrayRootError(errors, name);

  const createRowTemplate = useCallback(() => {
    const base = typeof emptyRow === 'function' ? emptyRow() : { ...(emptyRow || {}) };
    if (isPickMode && base[pickField] === undefined) {
      base[pickField] = true;
    }
    return base;
  }, [emptyRow, isPickMode, pickField]);

  const handleAddRow = () => {
    if (disabled || fields.length >= maxRows) return;
    const nextRow = createRowTemplate();
    append(nextRow);
    onRowAdded?.(nextRow, fields.length);
  };

  const handleDuplicateRow = (index) => {
    if (disabled || fields.length >= maxRows) return;
    const source = rows[index] || {};
    const cloned = { ...source };
    delete cloned.id;
    delete cloned.pk;
    append(cloned);
    onRowAdded?.(cloned, fields.length);
  };

  const handleRemoveRow = (index) => {
    if (disabled || fields.length <= minRows) return;
    const removedRow = rows[index];
    remove(index);
    onRowRemoved?.(removedRow, index);
  };

  const patchRow = useCallback(
    (index, patch) => {
      const current = rows[index] || {};
      const next = { ...current, ...patch };
      update(index, next);
    },
    [rows, update]
  );

  // Pick-mode selection summary & select-all handler
  const pickedCount = useMemo(() => {
    if (!isPickMode) return 0;
    return rows.filter((r) => Boolean(r?.[pickField])).length;
  }, [isPickMode, rows, pickField]);

  const allPicked = isPickMode && rows.length > 0 && pickedCount === rows.length;
  const somePicked = isPickMode && pickedCount > 0 && pickedCount < rows.length;

  const handleToggleAllPicked = (checked) => {
    if (!isPickMode || disabled) return;
    rows.forEach((row, index) => {
      if (typeof setValue === 'function') {
        setValue(`${name}.${index}.${pickField}`, checked, { shouldDirty: true });
      } else {
        update(index, { ...row, [pickField]: checked });
      }
    });
  };

  const hasActionsCol = !disabled && (allowRemove || allowDuplicate);
  const totalColSpan =
    columns.length +
    (isPickMode ? 1 : 0) +
    (showIndex ? 1 : 0) +
    (hasActionsCol ? 1 : 0);

  const resolvedFooterCells = useMemo(() => {
    if (typeof footerCells === 'function') return footerCells(rows);
    return Array.isArray(footerCells) ? footerCells : null;
  }, [footerCells, rows]);

  const renderCell = (col, row, index, rowDisabled) => {
    const fieldPath = col.name ? `${name}.${index}.${col.name}` : null;
    const cellError = col.name ? getRowFieldError(errors, name, index, col.name) : null;
    const colDisabled =
      disabled ||
      rowDisabled ||
      (typeof col.disabled === 'function' ? col.disabled(row, index) : Boolean(col.disabled));

    const colType = col.type || (col.compute ? 'computed' : 'text');

    if (typeof col.render === 'function') {
      return (
        <div>
          {col.render({
            control,
            setValue,
            name,
            fieldPath,
            index,
            row,
            value: col.name ? row?.[col.name] : undefined,
            error: cellError,
            disabled: colDisabled,
            patchRow: (patch) => patchRow(index, patch),
            remove: () => handleRemoveRow(index),
          })}
          {cellError && <div className="invalid-feedback d-block fs-11">{cellError}</div>}
        </div>
      );
    }

    if (colType === 'computed' || colType === 'readonly') {
      const rawValue =
        typeof col.compute === 'function'
          ? col.compute(row, index)
          : col.name
          ? row?.[col.name]
          : '';
      const displayValue =
        typeof col.format === 'function'
          ? col.format(rawValue, row, index)
          : col.isMoney || col.isCurrency
          ? formatAmount(rawValue)
          : rawValue ?? '—';

      return (
        <span
          className={`${col.isMoney || col.isCurrency || col.monospace ? 'font-monospace' : ''} ${
            col.bold ? 'fw-semibold' : ''
          } ${col.cellClassName || ''}`.trim()}
        >
          {displayValue}
        </span>
      );
    }

    if (!fieldPath) return null;

    if (colType === 'checkbox' || colType === 'switch') {
      return (
        <Controller
          control={control}
          name={fieldPath}
          render={({ field }) => (
            <div className="d-flex justify-content-center">
              <Form.Check
                type={colType === 'switch' ? 'switch' : 'checkbox'}
                checked={Boolean(field.value)}
                disabled={colDisabled}
                aria-label={col.label || col.name}
                onChange={(e) => {
                  const next = e.target.checked;
                  field.onChange(next);
                  col.onValueChange?.(next, { index, row, setValue, patchRow });
                }}
              />
            </div>
          )}
        />
      );
    }

    if (colType === 'select' || colType === 'dropdown') {
      const resolvedOptions =
        typeof col.options === 'function' ? col.options(row, index) : col.options || [];

      return (
        <Controller
          control={control}
          name={fieldPath}
          render={({ field }) => (
            <div>
              <UniversalSearchableDropdown
                options={resolvedOptions}
                fetchOptions={col.fetchOptions}
                value={field.value ?? ''}
                placeholder={col.placeholder || `Select ${col.label || ''}`}
                disabled={colDisabled}
                showIcon={false}
                isClearable={col.isClearable !== false}
                valueKey={col.valueKey}
                labelKey={col.labelKey}
                initialLabel={
                  typeof col.getInitialLabel === 'function'
                    ? col.getInitialLabel(row, index)
                    : col.initialLabelKey
                    ? row?.[col.initialLabelKey]
                    : undefined
                }
                error={cellError}
                onChange={(e) => {
                  const val = readEventValue(e);
                  field.onChange(val);
                  col.onValueChange?.(val, { index, row, setValue, patchRow });
                }}
              />
            </div>
          )}
        />
      );
    }

    if (colType === 'date') {
      return (
        <Controller
          control={control}
          name={fieldPath}
          render={({ field }) => (
            <div>
              <UniversalDatePicker
                type="date"
                value={field.value ?? ''}
                disabled={colDisabled}
                min={typeof col.min === 'function' ? col.min(row, index) : col.min}
                max={typeof col.max === 'function' ? col.max(row, index) : col.max}
                onChange={(e) => {
                  const val = readEventValue(e);
                  field.onChange(val);
                  col.onValueChange?.(val, { index, row, setValue, patchRow });
                }}
              />
              {cellError && <div className="invalid-feedback d-block fs-11">{cellError}</div>}
            </div>
          )}
        />
      );
    }

    const isNumeric =
      colType === 'number' ||
      colType === 'currency' ||
      colType === 'percent' ||
      colType === 'quantity';

    const dynamicMax =
      col.maxField && row?.[col.maxField] !== undefined && row?.[col.maxField] !== null
        ? Number(row[col.maxField])
        : typeof col.max === 'function'
        ? col.max(row, index)
        : col.max;

    const dynamicMin =
      typeof col.min === 'function' ? col.min(row, index) : col.min ?? (isNumeric ? 0 : undefined);

    return (
      <Controller
        control={control}
        name={fieldPath}
        render={({ field }) => {
          const exceedsMax =
            isNumeric &&
            !rowDisabled &&
            dynamicMax !== undefined &&
            dynamicMax !== null &&
            field.value !== '' &&
            Number(field.value) > Number(dynamicMax);

          const effectiveError =
            cellError || (exceedsMax ? `Max allowed: ${dynamicMax}` : null);

          return (
            <div>
              <Form.Control
                size="sm"
                type={isNumeric ? 'number' : 'text'}
                step={
                  col.step ??
                  (colType === 'quantity' ? '0.001' : isNumeric ? '0.01' : undefined)
                }
                min={dynamicMin}
                max={dynamicMax}
                placeholder={col.placeholder || ''}
                value={field.value ?? ''}
                disabled={colDisabled}
                isInvalid={Boolean(effectiveError)}
                aria-label={col.label || col.name}
                className={isNumeric ? 'text-end font-monospace' : ''}
                onBlur={field.onBlur}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val);
                  col.onValueChange?.(val, { index, row, setValue, patchRow });
                }}
              />
              {effectiveError && (
                <div className="invalid-feedback d-block fs-11">{effectiveError}</div>
              )}
            </div>
          );
        }}
      />
    );
  };

  return (
    <div className={`rhf-line-items-grid ${className}`.trim()}>
      {(title || headerActions || (allowAdd && !disabled) || isPickMode) && (
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-2">
          <div className="d-flex align-items-center gap-2">
            {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary" />}
            {title && <span className="fw-semibold text-body-emphasis fs-14">{title}</span>}
            <Badge
              bg="primary"
              className="badge-soft-primary border border-primary border-opacity-25 fs-11 fw-normal"
            >
              {isPickMode
                ? `${pickedCount} of ${fields.length} selected`
                : `${fields.length} ${fields.length === 1 ? 'line' : 'lines'}`}
            </Badge>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            {headerActions}
            {allowAdd && !disabled && (
              <AppButton
                type="button"
                variant="soft-primary"
                size="sm"
                icon="solar:add-circle-broken"
                disabled={fields.length >= maxRows}
                onClick={handleAddRow}
              >
                {addLabel}
              </AppButton>
            )}
          </div>
        </div>
      )}

      {arrayRootError && (
        <Alert variant="danger" className="py-2 px-3 mb-2 fs-12 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-circle-broken" className="fs-16 flex-shrink-0" />
          <span>{arrayRootError}</span>
        </Alert>
      )}

      <div className="table-responsive">
        <Table bordered size="sm" className="align-middle fs-13 mb-0">
          <thead className="table-light">
            <tr>
              {isPickMode && (
                <th className="text-center" style={{ width: 40 }}>
                  <Form.Check
                    type="checkbox"
                    aria-label="Select all lines"
                    checked={allPicked}
                    ref={(el) => {
                      if (el) el.indeterminate = somePicked;
                    }}
                    disabled={disabled || fields.length === 0}
                    onChange={(e) => handleToggleAllPicked(e.target.checked)}
                  />
                </th>
              )}
              {showIndex && (
                <th className="text-center text-muted" style={{ width: 42 }}>
                  #
                </th>
              )}
              {columns.map((col, idx) => {
                const isNum =
                  col.align === 'end' ||
                  col.align === 'right' ||
                  col.type === 'number' ||
                  col.type === 'currency' ||
                  col.type === 'percent' ||
                  col.type === 'quantity' ||
                  col.isMoney ||
                  col.isCurrency;
                const alignClass = isNum
                  ? 'text-end'
                  : col.align === 'center'
                  ? 'text-center'
                  : '';
                return (
                  <th
                    key={col.key || col.name || idx}
                    className={`${alignClass} ${col.headerClassName || ''}`.trim()}
                    style={{
                      minWidth: col.minWidth,
                      width: col.width,
                    }}
                  >
                    {col.label}
                    {col.required && <span className="text-danger ms-1">*</span>}
                  </th>
                );
              })}
              {hasActionsCol && (
                <th className="text-end" style={{ width: allowDuplicate ? 88 : 52 }}>
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {fields.length === 0 ? (
              <tr>
                <td colSpan={Math.max(1, totalColSpan)} className="text-center py-4 text-muted">
                  <div>{emptyText}</div>
                  {allowAdd && !disabled && (
                    <AppButton
                      type="button"
                      variant="soft-primary"
                      size="sm"
                      className="mt-2"
                      icon="solar:add-circle-broken"
                      onClick={handleAddRow}
                    >
                      {addLabel}
                    </AppButton>
                  )}
                </td>
              </tr>
            ) : (
              fields.map((fieldItem, index) => {
                const row = rows[index] || fieldItem;
                const isPicked = isPickMode ? Boolean(row?.[pickField]) : true;
                const rowDisabled = isPickMode && !isPicked;
                const rowLevelError = getRowFieldError(errors, name, index, null);

                return (
                  <React.Fragment key={fieldItem.fieldKey}>
                    <tr
                      data-line-index={index}
                      className={rowDisabled ? 'opacity-50 bg-light-subtle' : undefined}
                    >
                      {isPickMode && (
                        <td className="text-center">
                          <Controller
                            control={control}
                            name={`${name}.${index}.${pickField}`}
                            render={({ field }) => (
                              <Form.Check
                                type="checkbox"
                                aria-label={`Select line ${index + 1}`}
                                checked={Boolean(field.value)}
                                disabled={disabled}
                                onChange={(e) => field.onChange(e.target.checked)}
                              />
                            )}
                          />
                        </td>
                      )}
                      {showIndex && (
                        <td className="text-center text-muted font-monospace">{index + 1}</td>
                      )}
                      {columns.map((col, colIdx) => {
                        const isNum =
                          col.align === 'end' ||
                          col.align === 'right' ||
                          col.type === 'number' ||
                          col.type === 'currency' ||
                          col.type === 'percent' ||
                          col.type === 'quantity' ||
                          col.isMoney ||
                          col.isCurrency;
                        const alignClass = isNum
                          ? 'text-end'
                          : col.align === 'center'
                          ? 'text-center'
                          : '';
                        return (
                          <td
                            key={col.key || col.name || colIdx}
                            className={alignClass || undefined}
                          >
                            {renderCell(col, row, index, rowDisabled)}
                          </td>
                        );
                      })}
                      {hasActionsCol && (
                        <td className="text-end text-nowrap">
                          <div className="d-inline-flex align-items-center gap-1">
                            {allowDuplicate && (
                              <AppButton
                                type="button"
                                variant="soft-secondary"
                                size="sm"
                                className="p-1 d-inline-flex align-items-center justify-content-center"
                                style={{ width: 28, height: 28 }}
                                title="Duplicate line"
                                aria-label={`Duplicate line ${index + 1}`}
                                disabled={fields.length >= maxRows}
                                onClick={() => handleDuplicateRow(index)}
                              >
                                <IconifyIcon icon="solar:copy-broken" className="fs-15" />
                              </AppButton>
                            )}
                            {allowRemove && (
                              <AppButton
                                type="button"
                                variant="soft-danger"
                                size="sm"
                                className="p-1 d-inline-flex align-items-center justify-content-center"
                                style={{ width: 28, height: 28 }}
                                title="Remove line"
                                aria-label={`Remove line ${index + 1}`}
                                disabled={fields.length <= minRows}
                                onClick={() => handleRemoveRow(index)}
                              >
                                <IconifyIcon
                                  icon="solar:trash-bin-trash-broken"
                                  className="fs-15"
                                />
                              </AppButton>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                    {rowLevelError && (
                      <tr className="table-danger">
                        <td
                          colSpan={Math.max(1, totalColSpan)}
                          className="py-1 px-2 text-danger fs-11"
                        >
                          <IconifyIcon icon="solar:danger-circle-broken" className="me-1" />
                          Line #{index + 1}: {rowLevelError}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
          {resolvedFooterCells && resolvedFooterCells.length > 0 && (
            <tfoot className="table-light">
              <tr>
                {resolvedFooterCells.map((cell, idx) => (
                  <td
                    key={idx}
                    colSpan={cell.colSpan}
                    className={`${
                      cell.align === 'end' || cell.align === 'right'
                        ? 'text-end'
                        : cell.align === 'center'
                        ? 'text-center'
                        : ''
                    } ${cell.className || ''}`.trim()}
                  >
                    {cell.content}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </Table>
      </div>

      {typeof renderFooter === 'function' && (
        <div className="mt-2">{renderFooter(rows)}</div>
      )}
    </div>
  );
}
