'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import {
  contractApi,
  contractMilestoneApi,
} from '../../../utils/constructionApi';
import { milestoneSchema } from '../../../contracts/[id]/config/form.config';

const MilestoneModal = ({
  show = false,
  onHide = () => {},
  contractId,
  onSaved,
  onSubmit,
  submitting = false,
}) => {
  const form = useForm({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      name: '',
      milestone_value: '',
      trigger: '',
      target_pct: '',
      target_date: '',
      status: 'pending',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    getValues,
    formState: { isSubmitting },
  } = form;

  const { data: utilsRes } = useQuery({
    queryKey: ['construction-contract-milestone-triggers'],
    enabled: Boolean(show),
    staleTime: 5 * 60_000,
    queryFn: () => contractApi.getUtils({ static: true }),
  });

  const triggerOptions = useMemo(() => {
    const choices = utilsRes?.milestone_trigger || {};
    return Object.entries(choices).map(([value, label]) => ({
      value,
      label: String(label),
    }));
  }, [utilsRes]);

  const initializedRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initializedRef.current = false;
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    reset({
      name: '',
      milestone_value: '',
      trigger: triggerOptions[0]?.value || '',
      target_pct: '',
      target_date: '',
      status: 'pending',
    });
  }, [show, reset, triggerOptions]);

  useEffect(() => {
    if (show && triggerOptions.length > 0 && !getValues('trigger')) {
      setValue('trigger', triggerOptions[0].value);
    }
  }, [show, triggerOptions, getValues, setValue]);

  const handleValidSubmit = async (vals) => {
    const payload = {
      contract: contractId,
      name: vals.name,
      milestone_value: vals.milestone_value ? Number(vals.milestone_value) : null,
      trigger: vals.trigger || triggerOptions[0]?.value || '',
      target_pct: vals.target_pct ? Number(vals.target_pct) : null,
      target_date: vals.target_date || null,
      status: vals.status || 'pending',
    };
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await contractMilestoneApi.create(payload);
      showToast('Milestone added.', 'success');
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to add milestone.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Add Contract Milestone"
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Add"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput name="name" label="Name" required />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="milestone_value"
            label="Milestone Value"
            step="0.001"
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
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select trigger"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="target_pct" label="Target %" step="0.01" />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="target_date" label="Target Date" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default MilestoneModal;
