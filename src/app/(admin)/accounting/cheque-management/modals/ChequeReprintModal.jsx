'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFSearchableDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi';
import { toArray } from '../utils/helper';

export const chequeReprintSchema = z.object({
  template: z.string().optional().default(''),
  reason: z.string().trim().min(1, 'A reason is required to reprint'),
});

/** Reprint a previously-printed cheque. A reason is mandatory and audit-logged. */
const ChequeReprintModal = ({ cheque, companyId, onHide, onReprinted, showAlert }) => {
  const [busy, setBusy] = useState(false);

  const form = useForm({
    resolver: zodResolver(chequeReprintSchema),
    defaultValues: { template: '', reason: '' },
  });

  const { reset, setValue } = form;

  const cid = cheque?.company_id || cheque?.company || companyId || '';

  const { data: templates = [], error: templatesError } = useQuery({
    queryKey: ['cheque-print-templates', cid],
    queryFn: async () => {
      const res = await chequePrintApi.templates.list({ company: cid });
      return toArray(res?.data ?? res?.results ?? res);
    },
    enabled: Boolean(cheque && cid),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  useEffect(() => {
    if (templatesError) {
      showToast(templatesError.message || 'Failed to load templates', 'danger');
    }
  }, [templatesError]);

  const baseOptions = useMemo(
    () =>
      (templates || []).map((t) => ({
        value: String(t.id),
        label: `${t.name}${t.is_default ? ' (default)' : ''}`,
      })),
    [templates]
  );

  const templateOptions = useMemo(
    () => [{ value: '', label: 'Auto (bank / company default)' }, ...baseOptions],
    [baseOptions]
  );

  useEffect(() => {
    if (!cheque) return;
    reset({ template: '', reason: '' });
  }, [cheque, reset]);

  useEffect(() => {
    if (!cheque || templates.length === 0) return;
    const def = templates.find((t) => t.is_default) || templates[0];
    if (def?.id && !form.getValues('template')) {
      setValue('template', String(def.id));
    }
  }, [cheque, templates, form, setValue]);

  const handleValidatedSubmit = async (values) => {
    try {
      setBusy(true);
      const blob = await chequePrintApi.cheque.reprint(cheque.id, {
        reason: values.reason.trim(),
        template: values.template || undefined,
      });
      openPdfBlob(blob);
      if (showAlert) showAlert('Cheque reprinted', 'success');
      else showToast('Cheque reprinted', 'success');
      onReprinted?.();
    } catch (err) {
      handleFormError(err, form, { fallbackMessage: 'Failed to reprint cheque' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudModal
      show={Boolean(cheque)}
      onHide={onHide}
      size="md"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={busy}
      submitLabel="Reprint"
      submitIcon={<IconifyIcon icon="solar:printer-broken" className="me-1" />}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:refresh-square-broken" />
          Reprint Cheque {cheque ? `#${cheque.cheque_number}` : ''}
        </span>
      }
    >
      <Alert variant="warning" className="py-2 mb-3">
        This cheque has been printed <strong>{cheque?.print_count || 0}×</strong>. A reprint is
        audit-logged.
      </Alert>
      <div className="mb-3">
        <RHFSearchableDropdown
          name="template"
          label="Template"
          options={templateOptions}
          placeholder="Select Template..."
          showIcon={false}
        />
      </div>
      <RHFTextarea
        name="reason"
        label="Reason"
        rows={3}
        placeholder="e.g., printer jam / misalignment / cheque spoiled"
        required
      />
    </CrudModal>
  );
};

export default ChequeReprintModal;
