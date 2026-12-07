'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Alert, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '../../utils/zodResolver';
import { handleFormError } from '../../utils/handleFormError';
import { CrudModal } from '../crud/CrudModal';
import FormFieldRenderer from '../form/FormFieldRenderer';

/**
 * Builds a Zod schema dynamically from `requiresReason` and declarative `promptFields`.
 */
function buildWorkflowSchema({
  requiresReason,
  reasonField,
  reasonLabel,
  reasonRequired,
  minReasonLength,
  promptFields,
}) {
  const shape = {};

  if (requiresReason) {
    let fieldSchema = z.string().trim();
    if (reasonRequired) {
      fieldSchema = fieldSchema.min(
        Math.max(1, Number(minReasonLength) || 1),
        `${reasonLabel || 'Reason'} is required.`
      );
    }
    shape[reasonField] = fieldSchema;
  }

  (promptFields || []).forEach((pf) => {
    if (!pf?.name) return;
    const lbl = pf.label || pf.name;
    const isReq = Boolean(pf.required);

    if (pf.schema) {
      shape[pf.name] = pf.schema;
      return;
    }

    switch (pf.type) {
      case 'checkbox':
      case 'switch':
        shape[pf.name] = z.boolean().optional().default(Boolean(pf.defaultValue));
        break;
      case 'number':
      case 'integer':
      case 'currency':
      case 'percent': {
        let numSchema = z.union([z.string(), z.number()]);
        if (isReq) {
          numSchema = numSchema.refine((v) => String(v ?? '').trim() !== '' && !Number.isNaN(Number(v)), {
            message: `${lbl} is required.`,
          });
        } else {
          numSchema = numSchema.optional();
        }
        shape[pf.name] = numSchema;
        break;
      }
      default: {
        let strSchema = z.string().trim();
        if (isReq) {
          strSchema = strSchema.min(1, `${lbl} is required.`);
        } else {
          strSchema = strSchema.optional().default('');
        }
        shape[pf.name] = strSchema;
      }
    }
  });

  return z.object(shape);
}

/**
 * WorkflowActionModal
 *
 * Unified RHF + Zod modal for mutating workflow actions that require a reason,
 * reversal/posting date, or structured prompt fields (Reject, Cancel, Reverse,
 * Reopen, Revise, Hold, Credit Override, etc.).
 * Automatically invoked by DetailsHeader when an action declares `requiresReason: true`
 * or `promptFields: [...]`.
 */
export default function WorkflowActionModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  title = 'Confirm Action',
  message = '',
  itemName = '',
  variant = 'primary',
  icon = 'solar:shield-warning-broken',
  submitLabel = 'Confirm',
  cancelLabel = 'Cancel',
  size = 'md',
  irreversible = false,
  requiresReason = false,
  reasonField = 'reason',
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter a clear reason for the audit trail...',
  reasonRequired = true,
  minReasonLength = 1,
  promptFields = [],
  schema: customSchema = null,
  defaultValues: customDefaults = null,
  utilsApi,
  record = null,
  guideId,
}) {
  const effectiveFields = useMemo(() => {
    const list = [];
    if (requiresReason && !(promptFields || []).some((f) => f?.name === reasonField)) {
      list.push({
        name: reasonField,
        type: 'textarea',
        label: reasonLabel,
        placeholder: reasonPlaceholder,
        required: reasonRequired,
        rows: 3,
        col: 12,
      });
    }
    if (Array.isArray(promptFields) && promptFields.length > 0) {
      list.push(...promptFields);
    }
    return list;
  }, [requiresReason, reasonField, reasonLabel, reasonPlaceholder, reasonRequired, promptFields]);

  const effectiveSchema = useMemo(
    () =>
      customSchema ||
      buildWorkflowSchema({
        requiresReason,
        reasonField,
        reasonLabel,
        reasonRequired,
        minReasonLength,
        promptFields,
      }),
    [customSchema, requiresReason, reasonField, reasonLabel, reasonRequired, minReasonLength, promptFields]
  );

  const computedDefaults = useMemo(() => {
    const defs = {};
    effectiveFields.forEach((f) => {
      if (!f?.name) return;
      if (f.defaultValue !== undefined) {
        defs[f.name] = typeof f.defaultValue === 'function' ? f.defaultValue(record) : f.defaultValue;
      } else if (f.type === 'checkbox' || f.type === 'switch') {
        defs[f.name] = false;
      } else {
        defs[f.name] = '';
      }
    });
    return { ...defs, ...(customDefaults || {}) };
  }, [effectiveFields, customDefaults, record]);

  const form = useForm({
    resolver: zodResolver(effectiveSchema),
    defaultValues: computedDefaults,
  });

  const watchedValues = form.watch();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!show) {
      initializedRef.current = false;
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    form.reset(computedDefaults);
  }, [show, computedDefaults, form]);

  const cleanVariant = String(variant || 'primary').replace(/^(outline|soft)-/, '') || 'primary';

  const handleValidatedSubmit = async (values) => {
    if (typeof onSubmit !== 'function') return;
    try {
      await onSubmit(values, form);
    } catch (err) {
      handleFormError(err, form, `Failed to ${String(submitLabel || 'complete action').toLowerCase()}.`, {
        silent: true,
      });
      throw err;
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={() => {
        if (!submitting) onHide?.();
      }}
      title={title}
      icon={icon}
      size={size}
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={submitLabel}
      submitVariant={cleanVariant}
      cancelLabel={cancelLabel}
      guideId={guideId}
    >
      {message && (
        <p className="text-muted fs-13 mb-3">
          {message}
          {itemName ? (
            <>
              {' '}
              <strong className="text-body">{itemName}</strong>
            </>
          ) : null}
        </p>
      )}

      {irreversible && (
        <Alert variant={cleanVariant === 'danger' ? 'danger' : 'warning'} className="py-2 px-3 fs-12 mb-3">
          This action is permanent and will be recorded in the audit trail.
        </Alert>
      )}

      <Row className="g-3">
        {effectiveFields.map((field) => (
          <FormFieldRenderer
            key={field.name}
            field={field}
            watchedValues={watchedValues}
            record={record}
            utilsApi={field.utilsApi || utilsApi}
            guideId={guideId}
          />
        ))}
      </Row>
    </CrudModal>
  );
}
