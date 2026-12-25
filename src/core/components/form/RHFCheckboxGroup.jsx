'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';

/**
 * Controlled Checkbox Group for array-based selections (e.g. working_days, tracking_methods)
 *
 * @param {object} props
 * @param {string} props.name - Form field name (holds an array of values in form state)
 * @param {object} [props.control] - Optional explicit RHF control object
 * @param {string} [props.label] - Group title label
 * @param {boolean} [props.required=false] - Whether at least one selection is required
 * @param {Array<{value: string|number, label: string}>} props.options - List of checkbox items
 * @param {string} [props.maxHeight='250px'] - Max height for scrollable options box
 * @param {string} [props.valueKey='value'] - Property key for option value
 * @param {string} [props.labelKey='label'] - Property key for option label
 * @param {string} [props.className=''] - Outer container class name
 * @param {boolean} [props.disabled=false] - Whether all checkboxes are disabled
 */
export default function RHFCheckboxGroup({
  name,
  control,
  label,
  required = false,
  options = [],
  maxHeight = '250px',
  valueKey = 'value',
  labelKey = 'label',
  className = '',
  disabled = false,
  ...rest
}) {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;

  const getOptionValue = (opt) => {
    if (typeof valueKey === 'function') return String(valueKey(opt));
    return String(opt[valueKey] ?? opt.value ?? opt.id ?? opt);
  };

  const getOptionLabel = (opt) => {
    if (typeof labelKey === 'function') return String(labelKey(opt));
    return String(opt[labelKey] ?? opt.label ?? opt.name ?? opt);
  };

  return (
    <Controller
      name={name}
      control={effectiveControl}
      render={({ field, fieldState: { error } }) => {
        const currentList = Array.isArray(field.value) ? field.value.map(String) : [];
        const isInvalid = Boolean(error);

        const handleToggle = (optValue, checked) => {
          const next = checked
            ? [...currentList, optValue]
            : currentList.filter((item) => item !== optValue);
          field.onChange(next);
        };

        return (
          <Form.Group className={`rhf-checkbox-group ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <div
              className={`border rounded p-3 bg-light-subtle ${isInvalid ? 'border-danger' : ''}`}
              style={{ maxHeight, overflowY: 'auto' }}
              {...rest}
            >
              {options.map((opt, index) => {
                const optVal = getOptionValue(opt);
                const optLabel = getOptionLabel(opt);
                const isChecked = currentList.includes(optVal);
                const checkId = `rhf-check-${name}-${optVal}-${index}`;

                return (
                  <Form.Check
                    key={optVal}
                    type="checkbox"
                    id={checkId}
                    label={optLabel}
                    checked={isChecked}
                    disabled={disabled}
                    onChange={(e) => handleToggle(optVal, e.target.checked)}
                    className="mb-2"
                  />
                );
              })}
            </div>

            {isInvalid && error?.message && (
              <div className="text-danger fs-12 mt-1">
                {error.message}
              </div>
            )}
          </Form.Group>
        );
      }}
    />
  );
}
