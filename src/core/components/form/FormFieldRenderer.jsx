'use client';

import React from 'react';
import { Col } from 'react-bootstrap';
import { useFormContext } from 'react-hook-form';
import { subAnchor } from '@/guidance/anchor';

import RHFTextInput from './RHFTextInput';
import RHFNumberInput from './RHFNumberInput';
import RHFCurrencyInput from './RHFCurrencyInput';
import RHFPercentInput from './RHFPercentInput';
import RHFDatePicker from './RHFDatePicker';
import RHFTimePicker from './RHFTimePicker';
import RHFTextarea from './RHFTextarea';
import RHFSwitch from './RHFSwitch';
import RHFCheckbox from './RHFCheckbox';
import RHFCheckboxGroup from './RHFCheckboxGroup';
import RHFRadioGroup from './RHFRadioGroup';
import RHFFileInput from './RHFFileInput';
import RHFDropdown from './RHFDropdown';
import RHFMultiSelectDropdown from './RHFMultiSelectDropdown';
import RHFCompanyField from './RHFCompanyField';
import RHFSearchableCheckboxList from './RHFSearchableCheckboxList';

/**
 * Universal Form Field Renderer
 *
 * Declaratively maps a field configuration descriptor to standard RHF components.
 * Handles dynamic visibility (`when` / `hidden`), reactive dependencies (`dependsOn`, `dependencies`),
 * full ERP MetadataBuilder / System B dropdown overrides, edit-mode disabling,
 * guidance sub-anchors (`subAnchor(guideId, 'field.<name>')`), and `(val, form)` onChange callbacks.
 *
 * @param {object} props
 * @param {object} props.field - Field configuration descriptor
 * @param {object} props.watchedValues - Live watched form values
 * @param {boolean} [props.isEdit=false] - Whether form is in Edit mode
 * @param {object} [props.record] - Active record object (in edit mode)
 * @param {Function} [props.utilsApi] - Global utils API function fallback
 * @param {string} [props.guideId] - Parent modal/form guidance anchor prefix
 */
export default function FormFieldRenderer({
  field,
  watchedValues = {},
  isEdit = false,
  record = null,
  utilsApi,
  guideId,
}) {
  const form = useFormContext();

  // Grid Column Layout Resolution (hook kept unconditional before any early returns)
  const colProps = React.useMemo(() => {
    if (!field) return { md: 12 };
    if (typeof field.col === 'number') {
      return { md: field.col };
    }
    if (typeof field.col === 'object' && field.col !== null) {
      return field.col;
    }
    return { md: 12 };
  }, [field]);

  if (!field) return null;

  const evalCtx = { isEdit, record, form };

  // 1. Conditional Visibility (`when` & `hidden`)
  if (typeof field.when === 'function') {
    if (!field.when(watchedValues, evalCtx)) return null;
  }
  if (field.hidden === true || (typeof field.hidden === 'function' && field.hidden(watchedValues, evalCtx))) {
    return null;
  }

  // 2. Disabled State Evaluation
  const isDisabled = Boolean(
    field.disabled === true ||
    (isEdit && field.editDisabled) ||
    (typeof field.disabled === 'function' && field.disabled(watchedValues, evalCtx))
  );

  // 3. Guidance Anchor
  const fieldAnchor = field.guideAnchor
    ? typeof field.guideAnchor === 'string' && guideId && !field.guideAnchor.includes('.')
      ? subAnchor(guideId, `field.${field.guideAnchor}`)
      : { 'data-guide': field.guideAnchor }
    : guideId && field.name
      ? subAnchor(guideId, `field.${field.name}`)
      : {};

  // 4. Resolve Reactive Dependencies & Company Context
  const resolvedUtilsApi = field.utilsApi || utilsApi;
  const parentValue = field.dependsOn ? watchedValues[field.dependsOn] : undefined;
  const companyId = field.companyId !== undefined
    ? (typeof field.companyId === 'function' ? field.companyId(watchedValues, evalCtx) : field.companyId)
    : (field.dependsOn === 'company'
        ? parentValue
        : (watchedValues.company ||
            record?.company_information?.company_pk ||
            record?.company ||
            record?.company_details?.id));

  const resolvedDependencies =
    typeof field.dependencies === 'function'
      ? field.dependencies(watchedValues, evalCtx)
      : field.dependencies;

  const resolvedExtraParams =
    typeof field.extraParams === 'function'
      ? field.extraParams(watchedValues, evalCtx)
      : field.extraParams;

  const resolvedInitialOption =
    typeof field.initialOption === 'function'
      ? field.initialOption(record, { isEdit, watchedValues, form })
      : field.initialOption;

  const resolvedInitialLabel =
    typeof field.initialLabel === 'function'
      ? field.initialLabel(record, { isEdit, watchedValues, form })
      : field.initialLabel;

  const resolvedOptions =
    typeof field.options === 'function'
      ? field.options(watchedValues, evalCtx)
      : field.options;

  const resolvedMinDate =
    typeof (field.min ?? field.minDate) === 'function'
      ? (field.min ?? field.minDate)(watchedValues, evalCtx)
      : (field.min ?? field.minDate);

  const resolvedMaxDate =
    typeof (field.max ?? field.maxDate) === 'function'
      ? (field.max ?? field.maxDate)(watchedValues, evalCtx)
      : (field.max ?? field.maxDate);

  // Unified change handler that passes (val, form, extra) to field.onChange
  // while preserving field.onValueChange(val, opt, form)
  const buildValueChangeHandler = () => {
    if (!field.onChange && !field.onValueChange) return undefined;
    return (val, extra) => {
      if (typeof field.onChange === 'function') {
        field.onChange(val, form, extra);
      }
      if (typeof field.onValueChange === 'function') {
        field.onValueChange(val, extra, form);
      }
    };
  };
  const unifiedOnValueChange = buildValueChangeHandler();

  // 5. Render Custom Field Escape Hatch
  if (typeof field.render === 'function') {
    return (
      <Col {...colProps} className={field.colClassName} {...fieldAnchor}>
        {field.render({ form, watchedValues, field, isEdit, record, isDisabled, companyId })}
      </Col>
    );
  }

  // 6. Common Props for Standard Inputs
  const commonProps = {
    name: field.name,
    label: field.label,
    placeholder: field.placeholder,
    required:
      typeof field.required === 'function'
        ? Boolean(field.required(watchedValues, evalCtx))
        : field.required,
    disabled: isDisabled,
    helperText:
      typeof field.helperText === 'function'
        ? field.helperText(watchedValues, evalCtx)
        : field.helperText,
    className: field.className,
    ...field.props,
  };

  // Shared ERP MetadataBuilder & System B dropdown override props
  const erpDropdownOverrides = {
    protocol: field.protocol,
    lookupFn: field.lookupFn,
    dependencies: resolvedDependencies,
    apiKey: field.apiKey,
    responseKey: field.responseKey,
    searchParam: field.searchParam,
    pageParam: field.pageParam,
    valueKey: field.valueKey,
    labelKey: field.labelKey,
    companyParamKey: field.companyParamKey,
    extraParams: resolvedExtraParams,
    initialOption: resolvedInitialOption,
    initialLabel: resolvedInitialLabel,
    onOptionResolved: field.onOptionResolved,
    requiresCompany: field.requiresCompany,
    isStatic: field.isStatic,
    optionalDependencies: field.optionalDependencies,
    requiredDependencies: field.requiredDependencies,
    disabledPlaceholder: field.disabledPlaceholder,
    showLabel: field.showLabel,
  };

  // 7. Auto-Map Input by field.type
  const renderInput = () => {
    switch (field.type) {
      case 'company':
        return (
          <RHFCompanyField
            {...commonProps}
            record={record}
            isEdit={isEdit}
            utilsApi={resolvedUtilsApi}
            companies={field.companies}
            companyName={
              typeof field.companyName === 'function'
                ? field.companyName(record, evalCtx)
                : field.companyName
            }
            onValueChange={unifiedOnValueChange}
            resetFieldsOnChange={field.resetOnChange || field.resetFieldsOnChange}
            autoSelectSingle={field.autoSelectSingle}
            autoHideIfSingle={field.autoHideIfSingle}
            wrapCol={false}
          />
        );

      case 'dropdown':
      case 'select':
        return (
          <RHFDropdown
            {...commonProps}
            {...erpDropdownOverrides}
            type={field.registryType || field.lookupType || field.dropdownType}
            options={resolvedOptions}
            utilsApi={resolvedUtilsApi}
            companyId={companyId}
            resetFieldsOnChange={field.resetOnChange || field.resetFieldsOnChange}
            onValueChange={unifiedOnValueChange}
            quickCreate={field.quickCreate}
            isClearable={field.isClearable !== false}
            autoSelectSingle={field.autoSelectSingle}
            autoHideIfSingle={field.autoHideIfSingle}
          />
        );

      case 'multiSelect': {
        const resolvedInitialSelectedItems =
          (typeof field.initialSelectedItems === 'function'
            ? field.initialSelectedItems(record, { isEdit, watchedValues })
            : field.initialSelectedItems) ||
          record?.[`${field.name}_details`] ||
          record?.[`${field.name}_objects`] ||
          record?.[`${field.name}_data`] ||
          field.items ||
          resolvedOptions ||
          [];

        return (
          <RHFMultiSelectDropdown
            {...commonProps}
            {...erpDropdownOverrides}
            type={field.registryType || field.lookupType || field.dropdownType}
            items={field.items || resolvedOptions}
            initialSelectedItems={resolvedInitialSelectedItems}
            utilsApi={resolvedUtilsApi}
            companyId={companyId}
            reloadKey={parentValue || companyId}
            searchPlaceholder={field.searchPlaceholder}
            onValueChange={unifiedOnValueChange}
            formatOption={
              typeof field.formatOption === 'function'
                ? (opt, raw) => field.formatOption(opt, raw, { record, watchedValues, isEdit })
                : field.formatOption
            }
          />
        );
      }

      case 'searchableCheckboxList':
        return (
          <RHFSearchableCheckboxList
            {...commonProps}
            options={resolvedOptions || []}
            valueKey={field.valueKey}
            labelKey={field.labelKey}
            subLabelKey={field.subLabelKey}
            maxHeight={field.maxHeight}
            showSelectAll={field.showSelectAll}
            onValueChange={unifiedOnValueChange}
          />
        );

      case 'number':
      case 'integer':
        return (
          <RHFNumberInput
            {...commonProps}
            min={field.min}
            max={field.max}
            step={field.step}
            prefixIcon={field.prefixIcon}
            prefixText={field.prefixText}
            suffixText={field.suffixText}
            onValueChange={unifiedOnValueChange}
          />
        );

      case 'percent':
        return (
          <RHFPercentInput
            {...commonProps}
            min={field.min ?? 0}
            max={field.max ?? 100}
            step={field.step ?? 0.01}
          />
        );

      case 'currency':
        return (
          <RHFCurrencyInput
            {...commonProps}
            currencySymbol={field.currencySymbol || '৳'}
            min={field.min}
            max={field.max}
          />
        );

      case 'date':
        return (
          <RHFDatePicker
            {...commonProps}
            min={resolvedMinDate}
            max={resolvedMaxDate}
            onValueChange={unifiedOnValueChange}
          />
        );

      case 'time':
        return <RHFTimePicker {...commonProps} />;

      case 'textarea':
        return (
          <RHFTextarea
            {...commonProps}
            rows={field.rows || 3}
            maxLength={field.maxLength}
          />
        );

      case 'switch':
        return (
          <RHFSwitch
            {...commonProps}
            description={field.description}
            onChange={unifiedOnValueChange}
          />
        );

      case 'checkbox':
        return (
          <RHFCheckbox
            {...commonProps}
            onChange={unifiedOnValueChange}
          />
        );

      case 'checkboxGroup':
        return (
          <RHFCheckboxGroup
            {...commonProps}
            options={resolvedOptions || []}
          />
        );

      case 'radioGroup':
        return (
          <RHFRadioGroup
            {...commonProps}
            options={resolvedOptions || []}
          />
        );

      case 'file':
        return (
          <RHFFileInput
            {...commonProps}
            accept={field.accept}
            maxSizeMB={field.maxSizeMB}
          />
        );

      case 'text':
      case 'email':
      case 'password':
      default:
        return (
          <RHFTextInput
            {...commonProps}
            type={field.type || 'text'}
            prefixIcon={field.prefixIcon}
            prefixText={field.prefixText}
            suffixText={field.suffixText}
            onValueChange={unifiedOnValueChange}
          />
        );
    }
  };

  return (
    <Col {...colProps} className={field.colClassName} {...fieldAnchor}>
      {renderInput()}
    </Col>
  );
}
