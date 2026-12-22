'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalMultiSelectDropdown from '@/components/form/UniversalMultiSelectDropdown';
import { useDropdownSource } from '@/services/dropdown/useDropdownSource';
import { getDropdownConfig } from '@/config/dropdownRegistry';

/**
 * Universal Dropdown Component integrated with TanStack Query and Global Dropdown Registry.
 *
 * @param {object} props
 * @param {string} props.type - Registry lookup key ('employee', 'status', 'company', etc.)
 * @param {Function} [props.utilsApi] - Function to fetch utils
 * @param {string|number} [props.companyId] - Active company ID
 * @param {Record<string, any>} [props.dependencies] - Dependent filter values
 * @param {Array} [props.options] - Pre-supplied options array (skips network fetch)
 * @param {any} props.value - Selected value
 * @param {Function} props.onChange - Selection callback
 * @param {string} [props.label] - Label override
 * @param {string} [props.placeholder] - Placeholder override
 * @param {boolean} [props.required] - Mark field as required
 * @param {boolean} [props.disabled] - Disabled state
 * @param {boolean} [props.isInvalid] - Invalid validation state
 * @param {string} [props.errorMessage] - Validation error message to render below
 * @param {boolean} [props.isClearable=true] - Allows clearing selection
 * @param {boolean} [props.isMulti=false] - Multi-select mode
 * @param {string} [props.name] - Form field name
 * @param {string} [props.className] - Extra class name
 */
export default function GlobalDropdown({
  type,
  utilsApi,
  lookupFn,
  protocol,
  companyId,
  companyParamKey,
  dependencies,
  extraParams,
  options: directOptions,
  requiresCompany,
  apiKey,
  responseKey,
  searchParam,
  pageParam,
  valueKey,
  labelKey,
  humanize,
  isStatic,
  optionalDependencies,
  requiredDependencies,
  enabled = true,
  value,
  onChange,
  label,
  showLabel = true,
  placeholder,
  disabledPlaceholder,
  required = false,
  disabled = false,
  isInvalid = false,
  errorMessage,
  isClearable = true,
  isMulti = false,
  name,
  className = '',
  onOptionResolved,
  ...rest
}) {
  const registryConfig = useMemo(() => getDropdownConfig(type) || {}, [type]);

  const {
    options: fetchedOptions,
    rawData,
    hasMore,
    nextUrl,
    totalCount,
    fetchOptions,
    isLoading,
    config,
  } = useDropdownSource(type, {
    utilsApi,
    lookupFn,
    protocol,
    companyId,
    companyParamKey,
    dependencies,
    extraParams,
    options: directOptions,
    requiresCompany,
    apiKey,
    responseKey,
    searchParam,
    pageParam,
    valueKey,
    labelKey,
    humanize,
    isStatic,
    optionalDependencies,
    requiredDependencies,
    enabled,
  });

  const effectiveRequiresCompany =
    requiresCompany !== undefined
      ? Boolean(requiresCompany)
      : Boolean(config.requiresCompany);

  const resolvedLabel =
    showLabel === false || label === false || label === null || label === ''
      ? null
      : (label !== undefined ? label : config.label);
  const missingRequiredDeps = useMemo(() => {
    const reqs = config.requiredDependencies || registryConfig.requiredDependencies;
    if (!Array.isArray(reqs) || reqs.length === 0) return false;
    return reqs.some((depKey) => {
      const val = dependencies?.[depKey];
      return val === undefined || val === null || val === '';
    });
  }, [config.requiredDependencies, registryConfig.requiredDependencies, dependencies]);

  const resolvedDisabled = disabled || (effectiveRequiresCompany && !companyId) || missingRequiredDeps;
  const resolvedPlaceholder =
    resolvedDisabled && disabledPlaceholder
      ? disabledPlaceholder
      : placeholder !== undefined
      ? placeholder
      : (config.placeholder || 'Select...');

  const resolvedHasMore = rest.hasMore !== undefined ? rest.hasMore : hasMore;
  const resolvedNextUrl = rest.nextUrl !== undefined ? rest.nextUrl : nextUrl;
  const resolvedFetchOptions = rest.fetchOptions !== undefined ? rest.fetchOptions : fetchOptions;

  // Standardize change event handler so it accepts both (e) with e.target.value or raw (value)
  const handleChange = (e, opt) => {
    if (!onChange) return;
    const resolvedValue = e && e.target ? e.target.value : e;
    onChange(resolvedValue, opt);
    if (typeof onOptionResolved === 'function' && opt) {
      onOptionResolved(opt);
    }
  };

  // Notify parent of resolved option label whenever value matches an option
  useEffect(() => {
    if (value !== undefined && value !== null && value !== '' && Array.isArray(fetchedOptions) && fetchedOptions.length > 0) {
      const matched = fetchedOptions.find((o) => String(o.value) === String(value));
      if (matched && typeof onOptionResolved === 'function') {
        onOptionResolved(matched);
      }
    }
  }, [value, fetchedOptions, onOptionResolved]);

  const isCompany =
    type === 'company' ||
    name === 'company' ||
    registryConfig?.responseKey === 'companies';

  const shouldAutoHide =
    rest.autoHideIfSingle !== undefined
      ? Boolean(rest.autoHideIfSingle)
      : Boolean(isCompany && required);

  const shouldAutoSelect =
    Boolean(rest.autoSelectSingle || (isCompany && required)) &&
    fetchedOptions?.length === 1;

  // Auto-select when exactly 1 option is available and value is unset
  useEffect(() => {
    if (shouldAutoSelect && (!value || value === '')) {
      const singleVal = fetchedOptions[0]?.value;
      if (singleVal !== undefined && singleVal !== null && onChange) {
        onChange(singleVal, fetchedOptions[0]);
      }
    }
  }, [shouldAutoSelect, fetchedOptions, value, onChange]);

  const hiddenRef = useRef(null);

  // Intelligently collapse dedicated parent wrapper (Col, mb-3, etc.) when hidden single option
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = hiddenRef.current;
    if (!el) return;

    const parent = el.parentElement;
    if (shouldAutoHide && fetchedOptions?.length === 1 && parent) {
      const visibleSiblings = Array.from(parent.children).filter(
        (child) => child !== el && child.tagName !== 'SCRIPT' && child.style.display !== 'none'
      );
      if (visibleSiblings.length === 0) {
        parent.style.display = 'none';
        return () => {
          parent.style.display = '';
        };
      }
    }
  }, [shouldAutoHide, fetchedOptions?.length]);

  if (shouldAutoHide && fetchedOptions?.length === 1) {
    const singleVal = fetchedOptions[0]?.value;
    return (
      <div ref={hiddenRef} style={{ display: 'none' }} data-company-filter="true">
        <input
          type="hidden"
          name={name || type}
          value={value || singleVal || ''}
          data-company-hidden="true"
        />
      </div>
    );
  }

  if (isMulti) {
    return (
      <div className={`global-dropdown-container ${className}`}>
        <UniversalMultiSelectDropdown
          type={type}
          utilsApi={utilsApi}
          companyId={companyId}
          dependencies={dependencies}
          items={directOptions}
          value={value}
          onChange={handleChange}
          label={resolvedLabel}
          placeholder={resolvedPlaceholder}
          disabled={resolvedDisabled || isLoading}
          required={required}
          error={errorMessage || (isInvalid ? 'Invalid selection' : '')}
          {...rest}
        />
      </div>
    );
  }

  return (
    <div className={`global-dropdown-container ${className}`}>
      {resolvedLabel && (
        <label className="form-label fs-13 fw-semibold">
          {resolvedLabel}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}

      <UniversalSearchableDropdown
        name={name || type}
        options={fetchedOptions}
        value={value}
        onChange={(e, opt) => handleChange(e, opt)}
        placeholder={isLoading ? 'Loading options...' : resolvedPlaceholder}
        disabled={resolvedDisabled || isLoading}
        isClearable={isClearable}
        isMulti={false}
        isInvalid={isInvalid}
        loading={isLoading}
        showIcon={false}
        hasMore={resolvedHasMore}
        nextUrl={resolvedNextUrl}
        totalCount={totalCount}
        fetchOptions={resolvedFetchOptions}
        skipInitialFetch={rawData !== undefined && !isLoading}
        {...rest}
      />

      {isInvalid && errorMessage && (
        <div className="text-danger mt-1 small fw-semibold">
          {errorMessage}
        </div>
      )}
    </div>
  );
}
