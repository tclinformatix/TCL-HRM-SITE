'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';

/**
 * Controlled Radio Group for mutually exclusive choices integrated with React Hook Form
 *
 * @param {object} props
 * @param {string} props.name - Form field name (holds a single selected value)
 * @param {object} [props.control] - Optional explicit RHF control object
 * @param {string} [props.label] - Radio group label
 * @param {boolean} [props.required=false] - Whether a selection is required
 * @param {Array<{value: string|number, label: string, description?: string}>} props.options - Radio options
 * @param {boolean} [props.inline=false] - Whether to arrange radio options horizontally
 * @param {boolean} [props.disabled=false] - Whether all options are disabled
 * @param {string} [props.helperText] - Hint text beneath the group
 * @param {string} [props.className=''] - Container class name
 */
export default function RHFRadioGroup({
  name,
  control,
  label,
  required = false,
  options = [],
  inline = false,
  disabled = false,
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
        const currentValue = field.value !== undefined && field.value !== null ? String(field.value) : '';

        return (
          <Form.Group className={`rhf-radio-group mb-2 ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold d-block">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <div className={`rhf-radio-options ${inline ? 'd-flex flex-wrap gap-3 align-items-center' : ''}`}>
              {options.map((opt, idx) => {
                const optVal = typeof opt === 'object' ? String(opt.value) : String(opt);
                const optLabel = typeof opt === 'object' ? opt.label : String(opt);
                const optDesc = typeof opt === 'object' ? opt.description : null;
                const optDisabled = disabled || (typeof opt === 'object' && Boolean(opt.disabled));
                const radioId = `rhf-radio-${name}-${optVal}-${idx}`;

                return (
                  <div key={optVal} className={`rhf-radio-item ${inline ? '' : 'mb-2'}`}>
                    <Form.Check
                      type="radio"
                      id={radioId}
                      name={name}
                      label={<span className="fs-13 fw-semibold">{optLabel}</span>}
                      value={optVal}
                      checked={currentValue === optVal}
                      disabled={optDisabled}
                      isInvalid={isInvalid}
                      inline={inline}
                      onChange={() => field.onChange(typeof opt === 'object' && typeof opt.value === 'number' ? Number(optVal) : optVal)}
                      {...rest}
                    />
                    {optDesc && (
                      <div className="text-muted small ps-4 ms-1 mt-n1">
                        {optDesc}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {isInvalid && error?.message && (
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
