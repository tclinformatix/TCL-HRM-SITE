'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '../../utils/zodResolver';
import { CrudModal } from '../crud/CrudModal';
import FormFieldRenderer from './FormFieldRenderer';
import FormSection from './FormSection';

/**
 * Extracts a flat list of field descriptors from either `formConfig.fields`
 * or `formConfig.sections[].fields` (or both).
 */
export function flattenFormFields(formConfig) {
  if (!formConfig) return [];
  const flat = [];
  if (Array.isArray(formConfig.fields)) {
    flat.push(...formConfig.fields);
  }
  if (Array.isArray(formConfig.sections)) {
    formConfig.sections.forEach((section) => {
      if (Array.isArray(section?.fields)) {
        flat.push(...section.fields);
      }
    });
  }
  return flat;
}

/**
 * Computes initial form values for Create or Edit mode from `formConfig` and `record`.
 */
export function buildInitialFormValues(formConfig, record, isEdit) {
  const baseDefaults =
    typeof formConfig?.defaultValues === 'function'
      ? formConfig.defaultValues(record, { isEdit })
      : formConfig?.defaultValues || {};

  if (!record) return { ...baseDefaults };

  const customInitial =
    typeof formConfig?.initialValues === 'function'
      ? formConfig.initialValues(record, { isEdit })
      : formConfig?.initialValues || {};

  const editValues = {};
  flattenFormFields(formConfig).forEach((field) => {
    if (!field?.name) return;
    if (record[field.name] !== undefined) {
      editValues[field.name] = record[field.name];
    } else if (record[`${field.name}_id`] !== undefined) {
      editValues[field.name] = record[`${field.name}_id`];
    } else if (record[`${field.name}_details`]?.id !== undefined) {
      editValues[field.name] = record[`${field.name}_details`]?.id;
    }
  });

  return {
    ...baseDefaults,
    ...editValues,
    ...customInitial,
  };
}

/**
 * Declarative Form Modal: CrudFormModal
 *
 * Automatically renders a Create or Edit modal from a declarative `formConfig` descriptor.
 * Supports both flat `formConfig.fields` and multi-section `formConfig.sections`,
 * guards form resets with `initializedKeyRef` so background refetches never wipe unsaved edits,
 * forwards guidance anchors (`guideId`), and maps Zod v3/v4 schemas via `@/core` `zodResolver`.
 */
export default function CrudFormModal({
  show,
  onHide,
  title,
  icon,
  size = 'lg',
  formConfig = {},
  record = null,
  isEdit: propIsEdit,
  onSubmit,
  submitting = false,
  submitLabel,
  submitVariant,
  submitIcon,
  cancelLabel = 'Cancel',
  submitDisabled,
  guideId,
  beforeFields,
  afterFields,
  children,
}) {
  const isEdit = propIsEdit !== undefined ? propIsEdit : Boolean(record);
  const activeSchema = (isEdit && formConfig?.editSchema) || formConfig?.schema;
  const resolvedSize = size || formConfig?.size || 'lg';

  const initialDefaults = useMemo(
    () => buildInitialFormValues(formConfig, record, isEdit),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const form = useForm({
    resolver: activeSchema ? zodResolver(activeSchema) : undefined,
    defaultValues: initialDefaults,
  });

  const { watch, reset } = form;
  const watchedValues = watch();

  // Guard resets so background query refetches / fresh formConfig references
  // do NOT wipe out unsaved user input while the modal stays open.
  const initializedKeyRef = useRef(null);
  const recordKey = record
    ? `edit:${record.id ?? record.pk ?? record.project_code ?? record.code ?? '__record__'}`
    : 'create';

  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (initializedKeyRef.current === recordKey) return;
    initializedKeyRef.current = recordKey;
    reset(buildInitialFormValues(formConfig, record, isEdit));
  }, [show, recordKey, record, formConfig, isEdit, reset]);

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
          ? formConfig.transformSubmit(data, { isEdit, record, form })
          : data;
      await onSubmit(payload, form);
    }
  };

  const renderedBefore =
    typeof beforeFields === 'function'
      ? beforeFields({ form, watchedValues, isEdit, record, guideId })
      : beforeFields ||
        (typeof formConfig?.beforeFields === 'function'
          ? formConfig.beforeFields({ form, watchedValues, isEdit, record, guideId })
          : formConfig?.beforeFields);

  const renderedAfter =
    typeof afterFields === 'function'
      ? afterFields({ form, watchedValues, isEdit, record, guideId })
      : afterFields ||
        (typeof formConfig?.afterFields === 'function'
          ? formConfig.afterFields({ form, watchedValues, isEdit, record, guideId })
          : formConfig?.afterFields);

  const hasSections = Array.isArray(formConfig?.sections) && formConfig.sections.length > 0;
  const hasFlatFields = Array.isArray(formConfig?.fields) && formConfig.fields.length > 0;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={effectiveTitle}
      icon={icon || formConfig?.icon}
      size={resolvedSize}
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={effectiveSubmitLabel}
      submitVariant={submitVariant || formConfig?.submitVariant}
      submitIcon={submitIcon || formConfig?.submitIcon}
      cancelLabel={cancelLabel}
      submitDisabled={effectiveSubmitDisabled}
      guideId={guideId}
    >
      {renderedBefore}

      {hasSections && (
        <div className="d-flex flex-column gap-3">
          {formConfig.sections.map((section, idx) => {
            if (!section) return null;
            if (typeof section.when === 'function' && !section.when(watchedValues, { isEdit, record, form })) {
              return null;
            }
            if (section.hidden === true || (typeof section.hidden === 'function' && section.hidden(watchedValues, { isEdit, record, form }))) {
              return null;
            }
            return (
              <FormSection
                key={section.key || section.title || idx}
                title={section.title}
                subtitle={section.subtitle}
                icon={section.icon}
                badge={section.badge}
                badgeVariant={section.badgeVariant}
                collapsible={section.collapsible}
                defaultOpen={section.defaultOpen}
                bordered={section.bordered !== false}
                rowClassName={section.rowClassName || 'g-3'}
                className={section.className}
                guideId={section.guideId || (guideId && section.key ? `${guideId}.${section.key}` : undefined)}
              >
                {(section.fields || []).map((field) => (
                  <FormFieldRenderer
                    key={field.name}
                    field={field}
                    watchedValues={watchedValues}
                    isEdit={isEdit}
                    record={record}
                    utilsApi={section.utilsApi || formConfig?.utilsApi}
                    guideId={guideId}
                  />
                ))}
              </FormSection>
            );
          })}
        </div>
      )}

      {hasFlatFields && (
        <Row className={`g-3 ${hasSections ? 'mt-1' : ''}`.trim()}>
          {formConfig.fields.map((field) => (
            <FormFieldRenderer
              key={field.name}
              field={field}
              watchedValues={watchedValues}
              isEdit={isEdit}
              record={record}
              utilsApi={formConfig?.utilsApi}
              guideId={guideId}
            />
          ))}
        </Row>
      )}

      {renderedAfter}

      {typeof children === 'function'
        ? children({ form, watchedValues, isEdit, record })
        : children}
    </CrudModal>
  );
}
