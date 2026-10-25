'use client';

import React from 'react';
import { Col } from 'react-bootstrap';
import { useFormContext } from 'react-hook-form';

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

/**
 * Universal Form Field Renderer
 *
 * Declaratively maps a field configuration descriptor to standard RHF components.
 * Handles dynamic visibility (when), reactive dependencies (dependsOn), edit-mode disabling,
 * and responsive column layouts without writing repetitive JSX.
 *
 * @param {object} props
 * @param {object} props.field - Field configuration descriptor
 * @param {object} props.watchedValues - Live watched form values
 * @param {boolean} [props.isEdit=false] - Whether form is in Edit mode
 * @param {object} [props.record] - Active record object (in edit mode)
 * @param {Function} [props.utilsApi] - Global utils API function fallback
 */
export default function FormFieldRenderer({
  field,
  watchedValues = {},
  isEdit = false,
  record = null,
  utilsApi,
}) {
  const form = useFormContext();

  if (!field) return null;

  // 1. Conditional Visibility (when)
  if (typeof field.when === 'function') {
    const isVisible = Boolean(field.when(watchedValues, { isEdit, record }));
    if (!isVisible) return null;
  }

  // 2. Disabled State Evaluation
  const isDisabled = Boolean(
    field.disabled === true ||
    (isEdit && field.editDisabled) ||
    (typeof field.disabled === 'function' && field.disabled(watchedValues, { isEdit, record }))
  );

  // 3. Grid Column Layout Resolution
  const colProps = React.useMemo(() => {
    if (typeof field.col === 'number') {
      return { md: field.col };
    }
    if (typeof field.col === 'object' && field.col !== null) {
      return field.col;
    }
    return { md: 12 };
  }, [field.col]);

  // 4. Resolve Reactive Dependencies (e.g. company -> employees)
  const resolvedUtilsApi = field.utilsApi || utilsApi;
  const parentValue = field.dependsOn ? watchedValues[field.dependsOn] : undefined;
  const companyId = field.companyId
    ? (typeof field.companyId === 'function' ? field.companyId(watchedValues, { record, isEdit }) : field.companyId)
    : (field.dependsOn === 'company' ? parentValue : (watchedValues.company || record?.company || record?.company_details?.id));

  // 5. Render Custom Field Escape Hatch
  if (typeof field.render === 'function') {
    return (
      <Col {...colProps} className={field.colClassName}>
        {field.render({ form, watchedValues, field, isEdit, record, isDisabled })}
      </Col>
    );
  }

  // 6. Common Props for Standard Inputs
  const commonProps = {
    name: field.name,
    label: field.label,
    placeholder: field.placeholder,
    required: field.required,
    disabled: isDisabled,
    helperText: field.helperText,
    className: field.className,
    ...field.props,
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
            onValueChange={field.onChange || field.onValueChange}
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
            type={field.registryType || field.lookupType}
            options={field.options}
            utilsApi={resolvedUtilsApi}
            companyId={companyId}
            resetFieldsOnChange={field.resetOnChange || field.resetFieldsOnChange}
            onValueChange={field.onChange || field.onValueChange}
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
          field.options ||
          [];

        return (
          <RHFMultiSelectDropdown
            {...commonProps}
            type={field.registryType || field.lookupType}
            items={field.items || field.options}
            initialSelectedItems={resolvedInitialSelectedItems}
            utilsApi={resolvedUtilsApi}
            companyId={companyId}
            reloadKey={parentValue || companyId}
            searchPlaceholder={field.searchPlaceholder}
            formatOption={
              typeof field.formatOption === 'function'
                ? (opt, raw) => field.formatOption(opt, raw, { record, watchedValues, isEdit })
                : field.formatOption
            }
          />
        );
      }

      case 'number':
      case 'integer':
        return (
          <RHFNumberInput
            {...commonProps}
            min={field.min}
            max={field.max}
            step={field.step}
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
            minDate={field.minDate}
            maxDate={field.maxDate}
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
        return <RHFSwitch {...commonProps} />;

      case 'checkbox':
        return <RHFCheckbox {...commonProps} />;

      case 'checkboxGroup':
        return (
          <RHFCheckboxGroup
            {...commonProps}
            options={field.options || []}
          />
        );

      case 'radioGroup':
        return (
          <RHFRadioGroup
            {...commonProps}
            options={field.options || []}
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
          />
        );
    }
  };

  return (
    <Col {...colProps} className={field.colClassName}>
      {renderInput()}
    </Col>
  );
}
