'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Form } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { schedulesApi } from '../utils/schedulesApi';
import { templateApi } from '../../../../../structure/utils/structureApi';

export const instantiateTemplateSchema = z.object({
  template: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'Select a template.'),
});

const InstantiateTemplateModal = ({ show, onHide, scheduleId, onSuccess }) => {
  const [templates, setTemplates] = useState([]);

  const form = useForm({
    resolver: zodResolver(instantiateTemplateSchema),
    defaultValues: { template: '' },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    reset({ template: '' });
    templateApi
      .list('all')
      .then((d) =>
        setTemplates((d?.results || []).map((t) => ({ value: String(t.id), label: t.name })))
      )
      .catch(() => {});
  }, [show, reset]);

  const onValidSubmit = async (data) => {
    try {
      await schedulesApi.instantiateTemplate(scheduleId, data.template);
      showToast('Template instantiated into the WBS.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to instantiate template.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Instantiate Template"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Instantiate"
      submitting={isSubmitting}
    >
      <RHFSearchableDropdown
        name="template"
        label="Template"
        options={templates}
        placeholder="Select template"
        required
        showIcon={false}
      />
      <Form.Text muted>
        Materialises the template item tree into this schedule (calendar-aware dates).
      </Form.Text>
    </CrudModal>
  );
};

export default InstantiateTemplateModal;
