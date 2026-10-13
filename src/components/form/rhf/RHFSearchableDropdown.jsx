'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

/**
 * UniversalSearchableDropdown directly integrated with React Hook Form
 *
 * @param {object} props
 * @param {string} props.name - Form field name in React Hook Form
 * @param {object} [props.control] - Optional explicit RHF control object (falls back to useFormContext)
 * @param {string} [props.label] - Field label
 * @param {boolean} [props.required=false] - Whether field is required (renders red asterisk)
 * @param {string} [props.helperText] - Supplementary hint text beneath the dropdown
 * @param {string} [props.className=''] - Container class name
 * @param {Function} [props.onChange] - Optional side-effect change handler (val, opt) => void
 */
export default function RHFSearchableDropdown({
  name,
  control,
  label,
  required = false,
  helperText,
  className = '',
  onChange: customOnChange,
  compact = false,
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

        const handleChange = (e, opt) => {
          const val = e && e.target !== undefined ? e.target.value : e;
          field.onChange(val);
          if (typeof customOnChange === 'function') {
            customOnChange(val, opt);
          }
        };

        return (
          <Form.Group className={`rhf-searchable-dropdown ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <UniversalSearchableDropdown
              name={name}
              value={field.value ?? ''}
              onChange={handleChange}
              isInvalid={isInvalid}
              required={required}
              compact={compact}
              {...rest}
            />

            {isInvalid && error?.message && (
              <div className="text-danger fs-12 mt-1">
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
