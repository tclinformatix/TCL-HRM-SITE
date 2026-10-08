'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';

/**
 * Controlled Textarea with character counter and validation
 */
export default function RHFTextarea({
  name,
  control,
  label,
  placeholder,
  required = false,
  disabled = false,
  rows = 3,
  maxLength,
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
        const currentLength = (field.value || '').length;

        return (
          <Form.Group className={`rhf-textarea ${className}`}>
            <div className="d-flex justify-content-between align-items-center mb-1">
              {label && (
                <Form.Label className="fs-13 fw-semibold mb-0">
                  {label}
                  {required && <span className="text-danger ms-1">*</span>}
                </Form.Label>
              )}
              {maxLength && (
                <span className="text-muted fs-11">
                  {currentLength} / {maxLength}
                </span>
              )}
            </div>

            <Form.Control
              {...field}
              as="textarea"
              rows={rows}
              maxLength={maxLength}
              value={field.value ?? ''}
              placeholder={placeholder}
              disabled={disabled}
              isInvalid={isInvalid}
              style={{ resize: 'vertical' }}
              {...rest}
            />

            {isInvalid && (
              <Form.Control.Feedback type="invalid" className="d-block small fw-semibold">
                {error.message}
              </Form.Control.Feedback>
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
