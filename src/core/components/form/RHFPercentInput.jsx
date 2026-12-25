'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form, InputGroup } from 'react-bootstrap';

/**
 * Controlled Percentage Input with % suffix addon
 */
export default function RHFPercentInput({
  name,
  control,
  label,
  placeholder = '0.00',
  required = false,
  disabled = false,
  min = 0,
  max = 100,
  step = '0.01',
  helperText,
  className = '',
  ...rest
}) {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;

  return (
    <Controller
      name={name}
      control={effectiveControl}
      render={({ field, fieldState: { error } }) => {
        const isInvalid = Boolean(error);

        return (
          <Form.Group className={`rhf-percent-input ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <InputGroup hasValidation>
              <Form.Control
                {...field}
                type="number"
                min={min}
                max={max}
                step={step}
                value={field.value ?? ''}
                placeholder={placeholder}
                disabled={disabled}
                isInvalid={isInvalid}
                onWheel={(e) => e.target.blur()}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val === '' ? '' : Number(val));
                }}
                {...rest}
              />

              <InputGroup.Text className="fw-medium text-muted">%</InputGroup.Text>

              {isInvalid && (
                <Form.Control.Feedback type="invalid" className="d-block small fw-semibold">
                  {error.message}
                </Form.Control.Feedback>
              )}
            </InputGroup>

            {helperText && !isInvalid && (
              <Form.Text className="text-muted small">{helperText}</Form.Text>
            )}
          </Form.Group>
        );
      }}
    />
  );
}
