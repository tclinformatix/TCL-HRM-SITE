'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';
import UniversalMultiSelectDropdown from '@/components/form/UniversalMultiSelectDropdown';

/**
 * Controlled Universal Multi-Select Dropdown integrated with React Hook Form
 *
 * @param {object} props
 * @param {string} props.name - Form field name (holds an array of selected IDs in form state)
 * @param {object} [props.control] - Optional explicit RHF control object
 * @param {string} [props.label] - Field label above dropdown
 * @param {boolean} [props.required=false] - Whether field is required
 * @param {Array} [props.items=[]] - Available option items [{ id, name, ... }]
 * @param {string} [props.placeholder='Select options...'] - Dropdown placeholder
 * @param {boolean} [props.disabled=false] - Disabled state
 * @param {string} [props.helperText] - Hint text beneath the dropdown
 * @param {string} [props.className=''] - Container class name
 */
export default function RHFMultiSelectDropdown({
  name,
  control,
  label,
  required = false,
  items = [],
  initialSelectedItems = [],
  placeholder = 'Select options...',
  disabled = false,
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
        const selectedIds = Array.isArray(field.value)
          ? field.value.map(String)
          : field.value ? [String(field.value)] : [];

        const handleChange = (newIds, selectedItems) => {
          field.onChange(newIds);
          if (typeof customOnChange === 'function') {
            customOnChange(newIds, selectedItems);
          }
        };

        return (
          <Form.Group className={`rhf-multiselect-dropdown ${className}`}>
            <UniversalMultiSelectDropdown
              name={name}
              label={label}
              required={required}
              items={items}
              initialSelectedItems={initialSelectedItems}
              selectedIds={selectedIds}
              onChange={handleChange}
              placeholder={placeholder}
              disabled={disabled}
              error={isInvalid ? (error?.message || 'Invalid selection') : ''}
              {...rest}
            />

            {helperText && !isInvalid && (
              <Form.Text className="text-muted small">{helperText}</Form.Text>
            )}
          </Form.Group>
        );
      }}
    />
  );
}
