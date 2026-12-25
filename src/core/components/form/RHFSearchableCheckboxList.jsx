'use client';

import React, { useMemo, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form, InputGroup, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * RHFSearchableCheckboxList
 *
 * React Hook Form controlled searchable checkbox list.
 * Replaces legacy SearchableCheckboxList with first-class Zod validation,
 * select-all / clear-all controls, dark-theme compatibility, and clean search filtering.
 */
export default function RHFSearchableCheckboxList({
  name,
  control,
  label,
  options = [],
  valueKey = 'value',
  labelKey = 'label',
  subLabelKey = null,
  placeholder = 'Search options...',
  emptyText = 'No matching options found.',
  maxHeight = 240,
  required = false,
  disabled = false,
  showSelectAll = true,
  helperText,
  className = '',
  onChange,
  onValueChange,
}) {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;
  const [search, setSearch] = useState('');

  const normalizedOptions = useMemo(() => {
    if (!Array.isArray(options)) return [];
    const getVal = typeof valueKey === 'function' ? valueKey : (item) => item?.[valueKey] ?? item?.id;
    const getLabel =
      typeof labelKey === 'function' ? labelKey : (item) => item?.[labelKey] ?? item?.name ?? String(getVal(item) ?? '');
    const getSub =
      typeof subLabelKey === 'function'
        ? subLabelKey
        : subLabelKey
        ? (item) => item?.[subLabelKey]
        : null;

    return options.map((item) => {
      if (typeof item === 'string' || typeof item === 'number') {
        return { value: String(item), label: String(item), subLabel: '', raw: item };
      }
      const val = getVal(item);
      return {
        value: val !== undefined && val !== null ? String(val) : '',
        label: String(getLabel(item) ?? ''),
        subLabel: getSub ? String(getSub(item) ?? '') : '',
        disabled: Boolean(item?.disabled),
        raw: item,
      };
    });
  }, [options, valueKey, labelKey, subLabelKey]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.subLabel.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q)
    );
  }, [normalizedOptions, search]);

  return (
    <Controller
      name={name}
      control={effectiveControl}
      render={({ field, fieldState: { error } }) => {
        const isInvalid = Boolean(error);
        const current = Array.isArray(field.value) ? field.value.map(String) : [];
        const selectedSet = new Set(current);

        const updateSelection = (nextValues) => {
          field.onChange(nextValues);
          onValueChange?.(nextValues, formContext);
          onChange?.(nextValues, formContext);
        };

        const toggleValue = (val) => {
          if (disabled) return;
          const strVal = String(val);
          const next = selectedSet.has(strVal)
            ? current.filter((v) => v !== strVal)
            : [...current, strVal];
          updateSelection(next);
        };

        const selectableFiltered = filteredOptions.filter((o) => !o.disabled);
        const allFilteredSelected =
          selectableFiltered.length > 0 &&
          selectableFiltered.every((o) => selectedSet.has(o.value));

        const handleToggleAll = () => {
          if (disabled) return;
          if (allFilteredSelected) {
            const visibleSet = new Set(selectableFiltered.map((o) => o.value));
            updateSelection(current.filter((v) => !visibleSet.has(v)));
          } else {
            const merged = new Set(current);
            selectableFiltered.forEach((o) => merged.add(o.value));
            updateSelection(Array.from(merged));
          }
        };

        return (
          <Form.Group className={`rhf-searchable-checkbox-list ${className}`.trim()}>
            <div className="d-flex align-items-center justify-content-between mb-1">
              {label && (
                <Form.Label className="fs-13 fw-semibold mb-0">
                  {label}
                  {required && <span className="text-danger ms-1">*</span>}
                </Form.Label>
              )}
              <div className="d-flex align-items-center gap-2">
                {current.length > 0 && (
                  <Badge bg="primary-subtle" className="text-primary fs-11">
                    {current.length} selected
                  </Badge>
                )}
                {showSelectAll && selectableFiltered.length > 0 && !disabled && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none fs-12"
                    onClick={handleToggleAll}
                  >
                    {allFilteredSelected ? 'Clear shown' : 'Select shown'}
                  </button>
                )}
              </div>
            </div>

            <div className={`border rounded ${isInvalid ? 'border-danger' : ''}`}>
              <div className="p-2 border-bottom bg-light-subtle">
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-transparent border-end-0">
                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted fs-14" />
                  </InputGroup.Text>
                  <Form.Control
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={placeholder}
                    disabled={disabled}
                    className="border-start-0 shadow-none"
                  />
                </InputGroup>
              </div>

              <div
                className="p-2"
                style={{
                  maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
                  overflowY: 'auto',
                }}
              >
                {filteredOptions.length === 0 ? (
                  <div className="text-muted text-center py-3 fs-12">{emptyText}</div>
                ) : (
                  filteredOptions.map((opt) => {
                    const checked = selectedSet.has(opt.value);
                    const itemId = `${name}-chk-${opt.value}`;
                    return (
                      <Form.Check
                        key={opt.value}
                        id={itemId}
                        type="checkbox"
                        checked={checked}
                        disabled={disabled || opt.disabled}
                        onChange={() => toggleValue(opt.value)}
                        className="mb-1"
                        label={
                          <span className="d-inline-flex flex-column">
                            <span className="fs-13 text-body">{opt.label}</span>
                            {opt.subLabel && (
                              <small className="text-muted fs-11">{opt.subLabel}</small>
                            )}
                          </span>
                        }
                      />
                    );
                  })
                )}
              </div>
            </div>

            {isInvalid && (
              <div className="text-danger mt-1 small fw-semibold">{error.message}</div>
            )}

            {helperText && !isInvalid && (
              <Form.Text className="text-muted small">{helperText}</Form.Text>
            )}
          </Form.Group>
        );
      }}
    />
  );
}
