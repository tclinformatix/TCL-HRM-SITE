'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from 'react-bootstrap';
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
  const [templates, setTemplates] = useState([]);
  const [busy, setBusy] = useState(false);

  const form = useForm({
    resolver: zodResolver(chequeReprintSchema),
    defaultValues: { template: '', reason: '' },
  });

  const { reset, setValue } = form;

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
    if (!cheque) {
      setTemplates([]);
      return;
    }
    reset({ template: '', reason: '' });

    const cid = cheque.company_id || cheque.company || companyId;
    if (!cid) return;

    let active = true;
    chequePrintApi.templates
      .list({ company: cid })
      .then((res) => {
        if (!active) return;
        const fetched = toArray(res?.data ?? res?.results ?? res);
        setTemplates(fetched);
        const def = fetched.find((t) => t.is_default) || fetched[0];
        if (def?.id) setValue('template', String(def.id));
      })
      .catch((e) => {
        if (!active) return;
        setTemplates([]);
        showToast(e.message || 'Failed to load templates', 'danger');
      });

    return () => {
      active = false;
    };
  }, [cheque, companyId, reset, setValue]);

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
