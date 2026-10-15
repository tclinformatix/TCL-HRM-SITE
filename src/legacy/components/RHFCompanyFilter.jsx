'use client';

import React, { useEffect } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import CompanyFilter from '@/components/ui/CompanyFilter';

const extractValue = (item, key) => {
  if (!item) return '';
  if (typeof key === 'function') return key(item);
  if (typeof key === 'string' && item[key] !== undefined) return item[key];
  return item?.value ?? item?.id ?? item?.company_id ?? '';
};

/**
 * RHFCompanyFilter
 *
 * Enterprise React Hook Form wrapper for CompanyFilter.
 * - Completely eliminates manual `<Controller>` boilerplate.
 * - Automatically auto-populates and hides itself when only 1 company exists.
 * - Automatically wraps with a customizable margin container (e.g. `mb-3`) ONLY when visible.
 * - Displays Zod validation errors seamlessly.
 *
 * @param {object} props
 * @param {string} [props.name='company'] - React Hook Form field name
 * @param {object} [props.control] - Optional explicit RHF control object
 * @param {Array} [props.options=[]] - List of company objects
 * @param {boolean} [props.disabled=false] - Whether the field is disabled
 * @param {boolean} [props.required=true] - Whether selection is required
 * @param {string|Function} [props.valueKey='id'] - Key or extractor function for company ID
 * @param {string|Function} [props.labelKey] - Key or extractor function for company label
 * @param {boolean} [props.autoHideIfSingle=true] - Auto-hide and auto-select if 1 or 0 companies
 * @param {string} [props.className='mb-3'] - Wrapper class when rendered in a form/modal
 * @param {Function} [props.onChange] - Optional side-effect callback when value changes
 */
export default function RHFCompanyFilter({
  name = 'company',
  control,
  options = [],
  disabled = false,
  required = true,
  valueKey = 'id',
  labelKey = (c) => c?.name || c?.company_name || c?.label || '',
  autoHideIfSingle = true,
  className = 'mb-3',
  onChange: customOnChange,
  ...rest
}) {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;

  const singleCompany = options.length === 1 ? options[0] : null;
  const singleValue = singleCompany ? String(extractValue(singleCompany, valueKey)) : '';

  return (
    <Controller
      name={name}
      control={effectiveControl}
      render={({ field, fieldState: { error } }) => {
        const isSingle = autoHideIfSingle && options.length <= 1;

        // Auto-propagate single company value into React Hook Form state
        useEffect(() => {
          if (isSingle && singleValue && (!field.value || String(field.value) !== singleValue)) {
            field.onChange(singleValue);
            if (typeof customOnChange === 'function') {
              customOnChange(singleValue);
            }
          }
        }, [isSingle, singleValue, field.value]);

        const handleChange = (e) => {
          const val = e && e.target !== undefined ? e.target.value : e;
          field.onChange(val);
          if (typeof customOnChange === 'function') {
            customOnChange(val);
          }
        };

        // When only 1 company exists, render hidden input without any wrapper div or margin
        if (isSingle) {
          return (
            <input
              type="hidden"
              name={name}
              value={field.value || singleValue}
              data-company-filter="true"
            />
          );
        }

        const hasColClass = /\bcol(-|\b)/.test(className);
        const resolvedWrapperClass = hasColClass
          ? `rhf-company-filter ${className}`
          : `col-12 rhf-company-filter ${className}`;

        return (
          <div className={resolvedWrapperClass}>
            <CompanyFilter
              name={name}
              options={options}
              value={field.value ?? ''}
              onChange={handleChange}
              disabled={disabled}
              required={required}
              valueKey={valueKey}
              labelKey={labelKey}
              autoHideIfSingle={false}
              isInvalid={Boolean(error)}
              {...rest}
            />

            {error?.message && (
              <div className="text-danger fs-12 mt-1">
                {error.message}
              </div>
            )}
          </div>
        );
      }}
    />
  );
}
