'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';

/**
 * Controlled Bootstrap Switch Toggle
 */
export default function RHFSwitch({
  name,
  control,
  label,
  description,
  disabled = false,
  className = '',
  onChange: customOnChange,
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

        const handleChange = (e) => {
          field.onChange(e.target.checked);
          if (typeof customOnChange === 'function') {
            customOnChange(e.target.checked, e);
          }
        };

        return (
          <Form.Group className={`rhf-switch mb-2 ${className}`}>
            <Form.Check
              type="switch"
              id={`switch-${name}`}
              label={<span className="fs-13 fw-semibold">{label}</span>}
              checked={Boolean(field.value)}
              disabled={disabled}
              isInvalid={isInvalid}
              onChange={handleChange}
              {...rest}
            />

            {description && (
              <div className="text-muted small ps-4 ms-1 mt-n1">
                {description}
              </div>
            )}

            {isInvalid && (
              <Form.Control.Feedback type="invalid" className="d-block small fw-semibold ps-4 ms-1">
                {error.message}
              </Form.Control.Feedback>
            )}
          </Form.Group>
        );
      }}
    />
  );
}
