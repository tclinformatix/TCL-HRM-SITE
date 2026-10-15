'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Spinner } from 'react-bootstrap';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '../../utils/zodResolver';
import AppButton from '@/components/ui/AppButton';
import FormFieldRenderer from './FormFieldRenderer';

/**
 * Universal Headless Form Engine: CrudForm
 *
 * Renders any form from a declarative `formConfig` descriptor.
 * Completely container-agnostic: runs seamlessly inside a Modal, a Card, an Offcanvas Drawer, or a Full Page.
 *
 * @param {object} props
 * @param {object} props.formConfig - Form configuration descriptor ({ schema, defaultValues, fields, utilsApi })
 * @param {object} [props.record] - Record object for edit mode
 * @param {boolean} [props.isEdit] - Explicit edit mode flag (defaults to Boolean(record))
 * @param {Function} props.onSubmit - Submission callback: (data, form) => Promise<any>
 * @param {boolean} [props.submitting=false] - Submission pending state
 * @param {string} [props.submitLabel] - Label for submit button
 * @param {Function} [props.onCancel] - Cancel callback
 * @param {string} [props.cancelLabel='Cancel'] - Cancel button label
 * @param {React.ReactNode|boolean} [props.actions] - Custom actions slot, or false to suppress default buttons
 * @param {object} [props.form] - Optional externally provided useForm instance
 * @param {string} [props.className=''] - Container class name
 * @param {string} [props.rowClassName='g-3'] - Grid row class name
 * @param {React.ReactNode} [props.beforeFields] - Content rendered above fields
 * @param {React.ReactNode} [props.afterFields] - Content rendered below fields
 * @param {React.ReactNode|Function} [props.children] - Additional content slot
 */
export default function CrudForm({
  formConfig = {},
  record = null,
  isEdit: propIsEdit,
  onSubmit,
  submitting = false,
  submitLabel,
  onCancel,
  cancelLabel = 'Cancel',
  actions = true,
  form: externalForm,
  className = '',
  rowClassName = 'g-3',
  beforeFields = null,
  afterFields = null,
  children = null,
}) {
  const isEdit = propIsEdit !== undefined ? propIsEdit : Boolean(record);
  const activeSchema = (isEdit && formConfig?.editSchema) || formConfig?.schema;

  // 1. Initialize Form Instance if not externally supplied
  const internalForm = useForm({
    resolver: activeSchema ? zodResolver(activeSchema) : undefined,
    defaultValues: formConfig?.defaultValues || {},
  });

  const form = externalForm || internalForm;
  const { watch, reset, handleSubmit } = form;

  // 2. Live watched values for reactive evaluation
  const watchedValues = watch();

  // 3. Reset form when record changes or mode toggles
  useEffect(() => {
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
  }, [record, formConfig, reset]);

  // 4. Submission Handler
  const handleFormSubmit = async (data) => {
    if (typeof onSubmit === 'function') {
      const payload =
        typeof formConfig?.transformSubmit === 'function'
          ? formConfig.transformSubmit(data, { isEdit, record })
          : data;
      await onSubmit(payload, form);
    }
  };

  const effectiveSubmitLabel =
    submitLabel || (isEdit ? 'Save Changes' : 'Create Record');

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(handleFormSubmit)} className={className} noValidate>
        {beforeFields}

        {/* Declarative Responsive Grid */}
        <Row className={rowClassName}>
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

        {afterFields}

        {typeof children === 'function'
          ? children({ form, watchedValues, isEdit, record, submitting })
          : children}

        {/* Action Buttons (rendered if actions is not false and not custom node) */}
        {actions === true && (
          <div className="d-flex align-items-center justify-content-end gap-2 mt-4 pt-2 border-top">
            {onCancel && (
              <AppButton
                variant="outline-secondary"
                onClick={onCancel}
                disabled={submitting}
              >
                {cancelLabel}
              </AppButton>
            )}
            <AppButton
              type="submit"
              variant="primary"
              disabled={submitting}
            >
              {submitting && <Spinner size="sm" className="me-1" />}
              {effectiveSubmitLabel}
            </AppButton>
          </div>
        )}

        {React.isValidElement(actions) && actions}
      </form>
    </FormProvider>
  );
}
