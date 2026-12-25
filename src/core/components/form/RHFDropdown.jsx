'use client';

import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Form } from 'react-bootstrap';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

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
 * @param {Function} [props.onValueChange] - Optional side-effect callback when value changes (value, opt, form)
 * @param {Function|object} [props.quickCreate] - Optional inline "+ New" action ({ label, icon, title, onClick, disabled } or handler fn)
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
  quickCreate = null,
  label,
  placeholder,
  required = false,
  disabled = false,
  isClearable = true,
  isMulti = false,
  className = '',
  ...rest
}) {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;
  const quickCreateCfg =
    typeof quickCreate === 'function'
      ? { onClick: quickCreate }
      : quickCreate && typeof quickCreate === 'object'
      ? quickCreate
      : null;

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
            onValueChange(newVal, opt, formContext);
          }
        };

        const dropdownEl = (
          <GlobalDropdown
            name={name}
            type={type || name}
            utilsApi={utilsApi}
            companyId={companyId}
            dependencies={dependencies}
            options={options}
            value={field.value ?? ''}
            onChange={handleChange}
            label={quickCreateCfg ? false : label}
            showLabel={quickCreateCfg ? false : rest.showLabel}
            placeholder={placeholder}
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

        if (!quickCreateCfg) return dropdownEl;

        return (
          <Form.Group className={className}>
            <div className="d-flex align-items-center justify-content-between mb-1">
              {label ? (
                <Form.Label className="fs-13 fw-semibold mb-0">
                  {label}
                  {required && <span className="text-danger ms-1">*</span>}
                </Form.Label>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none d-inline-flex align-items-center gap-1 fs-12 fw-semibold"
                title={quickCreateCfg.title || quickCreateCfg.label || 'Quick Create'}
                disabled={disabled || Boolean(quickCreateCfg.disabled)}
                onClick={() => quickCreateCfg.onClick?.({ form: formContext, fieldName: name, companyId })}
              >
                <IconifyIcon icon={quickCreateCfg.icon || 'solar:add-circle-broken'} className="fs-14" />
                <span>{quickCreateCfg.label || 'New'}</span>
              </button>
            </div>
            {dropdownEl}
          </Form.Group>
        );
      }}
    />
  );
}
