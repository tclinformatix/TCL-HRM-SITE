'use client';

import React, { useEffect } from 'react';
import { Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal } from '../crud/CrudModal';
import FormFieldRenderer from './FormFieldRenderer';

/**
 * Declarative Form Modal: CrudFormModal
 *
 * Automatically renders a Create or Edit modal from a declarative `formConfig` descriptor.
 * Handles Zod validation, RHF lifecycle, auto-resetting on open, reactive dependencies,
 * and responsive grid layout.
 *
 * @param {object} props
 * @param {boolean} props.show - Modal visibility state
 * @param {Function} props.onHide - Modal close callback
 * @param {string} [props.title] - Modal header title
 * @param {string} [props.size='lg'] - Bootstrap modal size ('sm', 'md', 'lg', 'xl')
 * @param {object} props.formConfig - Form configuration descriptor ({ schema, defaultValues, fields, utilsApi, modelName })
 * @param {object} [props.record] - Record object for Edit mode
 * @param {boolean} [props.isEdit] - Explicit edit mode flag (defaults to Boolean(record))
 * @param {Function} props.onSubmit - Submission callback: (data, form) => Promise<any>
 * @param {boolean} [props.submitting=false] - Submission pending spinner state
 * @param {string} [props.submitLabel] - Label for the submit button
 * @param {string} [props.cancelLabel='Cancel'] - Label for the cancel button
 * @param {string} [props.guideId] - Guidance walkthrough anchor
 * @param {React.ReactNode|Function} [props.children] - Additional content slot
 */
export default function CrudFormModal({
  show,
  onHide,
  title,
  size = 'lg',
  formConfig = {},
  record = null,
  isEdit: propIsEdit,
  onSubmit,
  submitting = false,
  submitLabel,
  cancelLabel = 'Cancel',
  submitDisabled,
  guideId,
  beforeFields,
  afterFields,
  children,
}) {
  const isEdit = propIsEdit !== undefined ? propIsEdit : Boolean(record);
  const activeSchema = (isEdit && formConfig?.editSchema) || formConfig?.schema;

  const form = useForm({
    resolver: activeSchema ? zodResolver(activeSchema) : undefined,
    defaultValues: formConfig?.defaultValues || {},
  });

  const { watch, reset } = form;
  const watchedValues = watch();

  // Reset form when modal opens or record changes
  useEffect(() => {
    if (show) {
      if (record) {
        const customInitial =
          typeof formConfig?.initialValues === 'function'
            ? formConfig.initialValues(record)
            : {};
        const editValues = {};
        (formConfig?.fields || []).forEach((field) => {
          if (record[field.name] !== undefined) {
            editValues[field.name] = record[field.name];
          } else if (record[`${field.name}_id`] !== undefined) {
            editValues[field.name] = record[`${field.name}_id`];
          } else if (record[`${field.name}_details`]?.id !== undefined) {
            editValues[field.name] = record[`${field.name}_details`]?.id;
          }
        });

        reset({
          ...(formConfig?.defaultValues || {}),
          ...editValues,
          ...customInitial,
        });
      } else {
        reset(formConfig?.defaultValues || {});
      }
    }
  }, [show, record, formConfig, reset]);

  const effectiveTitle =
    title ||
    (isEdit
      ? `Edit ${formConfig?.modelName || 'Record'}`
      : `Create ${formConfig?.modelName || 'Record'}`);

  const effectiveSubmitLabel =
    submitLabel || (isEdit ? 'Save Changes' : 'Create');

  const effectiveSubmitDisabled =
    submitDisabled !== undefined
      ? submitDisabled
      : typeof formConfig?.submitDisabled === 'function'
      ? formConfig.submitDisabled(watchedValues, { form, isEdit, record })
      : Boolean(formConfig?.submitDisabled) || submitting;

  const handleFormSubmit = async (data) => {
    if (typeof onSubmit === 'function') {
      const payload =
        typeof formConfig?.transformSubmit === 'function'
          ? formConfig.transformSubmit(data, { isEdit, record })
          : data;
      await onSubmit(payload, form);
    }
  };

  const renderedBefore =
    typeof beforeFields === 'function'
      ? beforeFields({ form, watchedValues, isEdit, record })
      : beforeFields ||
        (typeof formConfig?.beforeFields === 'function'
          ? formConfig.beforeFields({ form, watchedValues, isEdit, record })
          : formConfig?.beforeFields);

  const renderedAfter =
    typeof afterFields === 'function'
      ? afterFields({ form, watchedValues, isEdit, record })
      : afterFields ||
        (typeof formConfig?.afterFields === 'function'
          ? formConfig.afterFields({ form, watchedValues, isEdit, record })
          : formConfig?.afterFields);

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={effectiveTitle}
      size={size}
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={effectiveSubmitLabel}
      cancelLabel={cancelLabel}
      submitDisabled={effectiveSubmitDisabled}
      guideId={guideId}
    >
      {renderedBefore}

      <Row className="g-3">
        {(formConfig?.fields || []).map((field) => (
          <FormFieldRenderer
            key={field.name}
            field={field}
            watchedValues={watchedValues}
            isEdit={isEdit}
            record={record}
            utilsApi={formConfig?.utilsApi}
          />
        ))}
      </Row>

      {renderedAfter}

      {typeof children === 'function'
        ? children({ form, watchedValues, isEdit, record })
        : children}
    </CrudModal>
  );
}
