'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import GlobalDropdown from '@/components/form/GlobalDropdown';

/**
 * Controlled Dropdown integrated with GlobalDropdown registry and React Hook Form
 *
 * @param {object} props
 * @param {string} props.name - Form field name
 * @param {string} props.type - Registry lookup key ('employee', 'status', 'company', etc.)
 * @param {Function} [props.utilsApi] - Function to fetch utils
 * @param {string|number} [props.companyId] - Active company ID
 * @param {Record<string, any>} [props.dependencies] - Dependent values
 * @param {Array} [props.options] - Pre-supplied options array
 * @param {string[]} [props.resetFieldsOnChange] - Field names to reset when this value changes
 * @param {Function} [props.onValueChange] - Optional side-effect callback when value changes (value, opt)
 */
export default function RHFDropdown({
  name,
  control,
  type,
  utilsApi,
  companyId,
  dependencies,
  options,
  resetFieldsOnChange = [],
  onValueChange,
  label,
  placeholder,
  disabledPlaceholder,
  required = false,
  disabled = false,
  isClearable = true,
  isMulti = false,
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

        const handleChange = (newVal, opt) => {
          field.onChange(newVal);

          // Reset dependent fields if requested
          if (Array.isArray(resetFieldsOnChange) && formContext?.setValue) {
            resetFieldsOnChange.forEach((targetField) => {
              formContext.setValue(targetField, '');
            });
          }

          if (typeof onValueChange === 'function') {
            onValueChange(newVal, opt);
          }
        };

        return (
          <GlobalDropdown
            name={name}
            type={type || name}
            utilsApi={utilsApi}
            companyId={companyId}
            dependencies={dependencies}
            options={options}
            value={field.value ?? ''}
            onChange={handleChange}
            label={label}
            placeholder={placeholder}
            disabledPlaceholder={disabledPlaceholder}
            required={required}
            disabled={disabled}
            isInvalid={isInvalid}
            errorMessage={error?.message}
            isClearable={isClearable}
            isMulti={isMulti}
            className={className}
            {...rest}
          />
        );
      }}
    />
  );
}
