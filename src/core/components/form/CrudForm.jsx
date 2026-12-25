'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Row, Spinner } from 'react-bootstrap';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '../../utils/zodResolver';
import AppButton from '@/components/ui/AppButton';
import FormFieldRenderer from './FormFieldRenderer';
import FormSection from './FormSection';
import { buildInitialFormValues } from './CrudFormModal';

/**
 * Universal Headless Form Engine: CrudForm
 *
 * Renders any form from a declarative `formConfig` descriptor (supporting both flat
 * `fields` and grouped `sections`). Container-agnostic: runs inside Modals, Cards,
 * Drawers, Config pages, or Full Pages.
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
  formId,
  className = '',
  rowClassName = 'g-3',
  guideId,
  beforeFields = null,
  afterFields = null,
  children = null,
}) {
  const isEdit = propIsEdit !== undefined ? propIsEdit : Boolean(record);
  const activeSchema = (isEdit && formConfig?.editSchema) || formConfig?.schema;

  const initialDefaults = useMemo(
    () => buildInitialFormValues(formConfig, record, isEdit),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // 1. Initialize Form Instance if not externally supplied
  const internalForm = useForm({
    resolver: activeSchema ? zodResolver(activeSchema) : undefined,
    defaultValues: initialDefaults,
  });

  const form = externalForm || internalForm;
  const { watch, reset, handleSubmit } = form;

  // 2. Live watched values for reactive evaluation
  const watchedValues = watch();

  // 3. Reset form only when record identity / mode actually changes (prevents refetch wipeout)
  const initializedKeyRef = useRef(null);
  const recordKey = record
    ? `edit:${record.id ?? record.pk ?? record.project_code ?? record.code ?? '__record__'}:${record.updated_at ?? ''}`
    : 'create';

  useEffect(() => {
    if (externalForm) return;
    if (initializedKeyRef.current === recordKey) return;
    initializedKeyRef.current = recordKey;
    reset(buildInitialFormValues(formConfig, record, isEdit));
  }, [externalForm, recordKey, record, formConfig, isEdit, reset]);

  // 4. Submission Handler
  const handleFormSubmit = async (data) => {
    if (typeof onSubmit === 'function') {
      const payload =
        typeof formConfig?.transformSubmit === 'function'
          ? formConfig.transformSubmit(data, { isEdit, record, form })
          : data;
      await onSubmit(payload, form);
    }
  };

  const effectiveSubmitLabel =
    submitLabel || (isEdit ? 'Save Changes' : 'Create Record');

  const hasSections = Array.isArray(formConfig?.sections) && formConfig.sections.length > 0;
  const hasFlatFields = Array.isArray(formConfig?.fields) && formConfig.fields.length > 0;

  return (
    <FormProvider {...form}>
      <form id={formId} onSubmit={handleSubmit(handleFormSubmit)} className={className} noValidate>
        {typeof beforeFields === 'function'
          ? beforeFields({ form, watchedValues, isEdit, record, submitting })
          : beforeFields}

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
                  rowClassName={section.rowClassName || rowClassName}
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
          <Row className={`${rowClassName} ${hasSections ? 'mt-1' : ''}`.trim()}>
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

        {typeof afterFields === 'function'
          ? afterFields({ form, watchedValues, isEdit, record, submitting })
          : afterFields}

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
