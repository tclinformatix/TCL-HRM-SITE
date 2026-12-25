'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form, InputGroup } from 'react-bootstrap';

/**
 * Controlled Currency / Monetary Input with symbol prefix and validation
 */
export default function RHFCurrencyInput({
  name,
  control,
  label,
  placeholder = '0.00',
  currency = '৳',
  required = false,
  disabled = false,
  allowNegative = false,
  min = 0,
  max,
  step = '0.01',
  suffixText,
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
          <Form.Group className={`rhf-currency-input ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <InputGroup hasValidation>
              <InputGroup.Text className="fw-medium text-muted">
                {currency}
              </InputGroup.Text>

              <Form.Control
                {...field}
                type="number"
                min={allowNegative ? undefined : min}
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

              {suffixText && (
                <InputGroup.Text className="fw-medium text-muted">
                  {suffixText}
                </InputGroup.Text>
              )}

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
