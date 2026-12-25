'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form, InputGroup } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Controlled Time Picker Input integrated with React Hook Form
 *
 * @param {object} props
 * @param {string} props.name - Form field name (holds a time string e.g. "09:00" or "09:00:00")
 * @param {object} [props.control] - Optional explicit RHF control object
 * @param {string} [props.label] - Field label
 * @param {boolean} [props.required=false] - Whether time input is required
 * @param {string} [props.step='60'] - Step in seconds ('60' for minutes, '1' for seconds)
 * @param {string} [props.min] - Earliest allowed time
 * @param {string} [props.max] - Latest allowed time
 * @param {boolean} [props.disabled=false] - Disabled state
 * @param {string} [props.prefixIcon='solar:clock-circle-bold'] - Icon to display
 * @param {string} [props.helperText] - Hint text beneath the input
 * @param {string} [props.className=''] - Container class name
 */
export default function RHFTimePicker({
  name,
  control,
  label,
  required = false,
  step = '60',
  min,
  max,
  disabled = false,
  prefixIcon = 'solar:clock-circle-bold',
  helperText,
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
          const val = e.target.value;
          field.onChange(val);
          if (typeof customOnChange === 'function') {
            customOnChange(val, e);
          }
        };

        return (
          <Form.Group className={`rhf-time-picker mb-3 ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <InputGroup hasValidation>
              {prefixIcon && (
                <InputGroup.Text>
                  <IconifyIcon icon={prefixIcon} width={16} height={16} />
                </InputGroup.Text>
              )}

              <Form.Control
                type="time"
                name={name}
                step={step}
                min={min}
                max={max}
                value={field.value ?? ''}
                disabled={disabled}
                isInvalid={isInvalid}
                onChange={handleChange}
                {...rest}
              />

              {isInvalid && error?.message && (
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
