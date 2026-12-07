'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';

/**
 * Controlled Universal Date Picker for React Hook Form
 */
export default function RHFDatePicker({
  name,
  control,
  label,
  required = false,
  disabled = false,
  helperText,
  min,
  max,
  minDate,
  maxDate,
  className = '',
  onChange,
  onValueChange,
  ...rest
}) {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;
  const resolvedMin = min ?? minDate;
  const resolvedMax = max ?? maxDate;

  return (
    <Controller
      name={name}
      control={effectiveControl}
      render={({ field, fieldState: { error } }) => {
        const isInvalid = Boolean(error);

        return (
          <Form.Group className={`rhf-datepicker ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <UniversalDatePicker
              name={name}
              value={field.value ?? ''}
              onChange={(e) => {
                const val = e && e.target ? e.target.value : e;
                field.onChange(val);
                if (typeof onValueChange === 'function') {
                  onValueChange(val);
                }
                if (typeof onChange === 'function') {
                  onChange(val, e);
                }
              }}
              disabled={disabled}
              isInvalid={isInvalid}
              required={required}
              min={resolvedMin}
              max={resolvedMax}
              {...rest}
            />

            {isInvalid && (
              <div className="text-danger mt-1 small fw-semibold">
                {error.message}
              </div>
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
