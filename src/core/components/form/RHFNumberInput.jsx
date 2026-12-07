'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form, InputGroup } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Controlled Number Input with mouse-wheel scroll guard and numeric casting
 */
export default function RHFNumberInput({
  name,
  control,
  label,
  placeholder,
  required = false,
  disabled = false,
  helperText,
  prefixIcon,
  prefixText,
  suffixText,
  min,
  max,
  step = 'any',
  className = '',
  onChange: customOnChange,
  onValueChange,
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
          <Form.Group className={`rhf-number-input ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <InputGroup hasValidation>
              {prefixIcon && (
                <InputGroup.Text>
                  <IconifyIcon icon={prefixIcon} />
                </InputGroup.Text>
              )}
              {prefixText && <InputGroup.Text>{prefixText}</InputGroup.Text>}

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
                {...rest}
                onWheel={(e) => e.target.blur()} // Guard against mouse-wheel number changing
                onChange={(e) => {
                  const val = e.target.value;
                  const parsed = val === '' ? '' : Number(val);
                  field.onChange(parsed);
                  if (typeof onValueChange === 'function') {
                    onValueChange(parsed, e);
                  }
                  if (typeof customOnChange === 'function') {
                    customOnChange(parsed, e);
                  }
                }}
              />

              {suffixText && <InputGroup.Text>{suffixText}</InputGroup.Text>}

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
