'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { wipApi } from '../../../../utils/wipApi';
import {
  buildReliefUpdatePayload,
  reliefEditSchema,
} from '../../../../wip-relief/[id]/config/form.config';

const EditReliefModal = ({
  show = false,
  onHide = () => {},
  relief = null,
  record = null,
  company = '',
  companyId = '',
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const activeDoc = record || relief || null;
  const resolvedCompany = company || companyId || activeDoc?.company || '';

  const form = useForm({
    resolver: zodResolver(reliefEditSchema),
    defaultValues: {
      contract: '',
      trigger: 'manual',
      relief_date: '',
      narration: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const { data: utilsRes } = useQuery({
    queryKey: ['construction-wip-relief-edit-utils', resolvedCompany],
    enabled: Boolean(show && resolvedCompany),
    staleTime: 60_000,
    queryFn: () =>
      wipApi.wipReliefUtils({
        company_id: resolvedCompany,
        contract: 'true',
        static: 'true',
      }),
  });

  const contractOptions = useMemo(
    () =>
      (utilsRes?.contract?.results || []).map((c) => ({
        value: String(c.id),
        label: `${c.contract_no} — ${c.title}`,
      })),
    [utilsRes]
  );

  const triggerOptions = useMemo(
    () =>
      Object.entries(utilsRes?.trigger_choice || {}).map(([value, label]) => ({
        value,
        label: String(label),
      })),
    [utilsRes]
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !activeDoc?.id) {
      initializedKeyRef.current = null;
      return;
    }
    const key = `edit:${activeDoc.id}:${activeDoc.updated_at || ''}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    reset({
      contract: activeDoc.contract ? String(activeDoc.contract) : '',
      trigger: activeDoc.trigger || 'manual',
      relief_date: activeDoc.relief_date || '',
      narration: activeDoc.narration || '',
    });
  }, [show, activeDoc, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildReliefUpdatePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await wipApi.updateRelief(activeDoc.id, payload);
      showToast('Relief document updated.', 'success');
      onSaved?.();
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to update relief.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit WIP Relief — ${activeDoc?.relief_no || ''}`}
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save Changes"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Label className="fs-12 fw-semibold mb-1">Contract</Form.Label>
          <Controller
            control={control}
            name="contract"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={contractOptions}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="No contract (optional)"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">Trigger</Form.Label>
          <Controller
            control={control}
            name="trigger"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={triggerOptions}
                value={field.value || 'manual'}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select Trigger"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="relief_date" label="Relief Date" required />
        </Col>
        <Col md={12}>
          <RHFTextarea name="narration" label="Narration" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditReliefModal;
