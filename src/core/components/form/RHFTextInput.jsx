'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form, InputGroup } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Controlled Text Input using React Hook Form
 */
export default function RHFTextInput({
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
  className = '',
  inputClassName = '',
  labelClassName = 'fs-13 fw-semibold',
  type = 'text',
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
          <Form.Group className={`rhf-text-input ${className}`}>
            {label && (
              <Form.Label className={labelClassName}>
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
                value={field.value ?? ''}
                type={type}
                placeholder={placeholder}
                disabled={disabled}
                isInvalid={isInvalid}
                className={inputClassName || undefined}
                {...rest}
                onChange={(e) => {
                  field.onChange(e);
                  if (typeof onValueChange === 'function') {
                    onValueChange(e.target.value, e);
                  }
                  if (typeof customOnChange === 'function') {
                    customOnChange(e);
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
