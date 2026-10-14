'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';

/**
 * Controlled Single Boolean Checkbox integrated with React Hook Form
 *
 * @param {object} props
 * @param {string} props.name - Form field name (holds a boolean in form state)
 * @param {object} [props.control] - Optional explicit RHF control object
 * @param {React.ReactNode} props.label - Checkbox label
 * @param {string} [props.description] - Supplementary hint text beneath the checkbox
 * @param {boolean} [props.disabled=false] - Disabled state
 * @param {boolean} [props.required=false] - Whether checkbox is required (e.g. Terms acceptance)
 * @param {string} [props.className=''] - Container class name
 */
export default function RHFCheckbox({
  name,
  control,
  label,
  description,
  disabled = false,
  required = false,
  className = '',
  id,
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
        const inputId = id || `rhf-checkbox-${name}`;

        return (
          <Form.Group className={`rhf-checkbox mb-2 ${className}`}>
            <Form.Check
              type="checkbox"
              id={inputId}
              label={
                <span className="fs-13 fw-semibold">
                  {label}
                  {required && <span className="text-danger ms-1">*</span>}
                </span>
              }
              checked={Boolean(field.value)}
              disabled={disabled}
              isInvalid={isInvalid}
              onChange={(e) => field.onChange(e.target.checked)}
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
