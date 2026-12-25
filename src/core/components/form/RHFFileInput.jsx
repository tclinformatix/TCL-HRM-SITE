'use client';

import React, { useRef } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form, InputGroup, Button, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Controlled File Upload Input integrated with React Hook Form
 *
 * @param {object} props
 * @param {string} props.name - Form field name
 * @param {object} [props.control] - Optional explicit RHF control object
 * @param {string} [props.label] - Field label
 * @param {boolean} [props.required=false] - Whether file upload is required
 * @param {boolean} [props.multiple=false] - Whether multiple files are allowed
 * @param {string} [props.accept] - Accepted file types/extensions (e.g. ".pdf,image/*")
 * @param {boolean} [props.disabled=false] - Disabled state
 * @param {string} [props.helperText] - Hint text beneath the input
 * @param {string} [props.className=''] - Container class name
 */
export default function RHFFileInput({
  name,
  control,
  label,
  required = false,
  multiple = false,
  accept,
  disabled = false,
  helperText,
  className = '',
  onChange: customOnChange,
  ...rest
}) {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;
  const inputRef = useRef(null);

  return (
    <Controller
      name={name}
      control={effectiveControl}
      render={({ field, fieldState: { error } }) => {
        const isInvalid = Boolean(error);
        const selectedValue = field.value;

        const filesList = Array.isArray(selectedValue)
          ? selectedValue
          : selectedValue instanceof File
          ? [selectedValue]
          : [];

        const handleChange = (e) => {
          const files = e.target.files;
          let valueToSet = null;
          if (files && files.length > 0) {
            valueToSet = multiple ? Array.from(files) : files[0];
          }
          field.onChange(valueToSet);
          if (typeof customOnChange === 'function') {
            customOnChange(valueToSet, e);
          }
        };

        const handleClear = () => {
          if (inputRef.current) {
            inputRef.current.value = '';
          }
          field.onChange(multiple ? [] : null);
        };

        return (
          <Form.Group className={`rhf-file-input mb-3 ${className}`}>
            {label && (
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger ms-1">*</span>}
              </Form.Label>
            )}

            <InputGroup hasValidation>
              <Form.Control
                ref={inputRef}
                type="file"
                name={name}
                multiple={multiple}
                accept={accept}
                disabled={disabled}
                isInvalid={isInvalid}
                onChange={handleChange}
                {...rest}
              />
              {filesList.length > 0 && !disabled && (
                <Button
                  variant="outline-secondary"
                  size="sm"
                  type="button"
                  onClick={handleClear}
                  title="Clear selected file"
                >
                  <IconifyIcon icon="solar:close-circle-bold" width={16} height={16} />
                </Button>
              )}
            </InputGroup>

            {filesList.length > 0 && (
              <div className="d-flex flex-wrap gap-1 mt-1">
                {filesList.map((f, i) => (
                  <Badge key={i} bg="secondary" className="fw-normal text-truncate" style={{ maxWidth: '280px' }}>
                    {f.name} {f.size ? `(${(f.size / 1024).toFixed(0)} KB)` : ''}
                  </Badge>
                ))}
              </div>
            )}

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
