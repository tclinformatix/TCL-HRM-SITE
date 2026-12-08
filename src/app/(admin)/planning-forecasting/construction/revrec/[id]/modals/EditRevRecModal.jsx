'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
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
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { revenueRecognitionApi } from '../../../utils/constructionApi';
import {
  buildRevRecUpdatePayload,
  revRecEditSchema,
} from '../config/form.config';

const EditRevRecModal = ({
  show = false,
  onHide = () => {},
  record = null,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const form = useForm({
    resolver: zodResolver(revRecEditSchema),
    defaultValues: {
      method: 'cost_to_cost',
      as_of_date: '',
      period_label: '',
      percent_complete: '',
      estimated_cost: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const method = useWatch({ control, name: 'method' }) || 'cost_to_cost';

  const { options } = useDependencyDropdowns(
    revenueRecognitionApi.getUtils,
    {
      method: {
        apiKey: 'static',
        responseKey: 'method_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
    },
    { syncUrl: false }
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !record?.id) {
      initializedKeyRef.current = null;
      return;
    }
    const key = `edit:${record.id}:${record.updated_at || ''}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    reset({
      method: record.method || 'cost_to_cost',
      as_of_date: record.as_of_date || '',
      period_label: record.period_label || '',
      percent_complete:
        record.percent_complete != null
          ? Number(record.percent_complete).toFixed(3)
          : '',
      estimated_cost:
        record.estimated_cost_snapshot != null
          ? Number(record.estimated_cost_snapshot).toFixed(3)
          : '',
    });
  }, [show, record, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildRevRecUpdatePayload(vals);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await revenueRecognitionApi.update(record.id, payload);
      showToast('Revenue recognition run updated successfully.', 'success');
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to update run.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit POC Revenue Run — ${record?.run_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save Changes"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={4}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Method <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="method"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.method || []}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                showIcon={false}
                isClearable={false}
              />
            )}
          />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="as_of_date" label="As Of Date" required />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="period_label"
            label="Period Label"
            placeholder="e.g. Jul-2026"
          />
        </Col>
        {['measured', 'manual'].includes(method) && (
          <Col md={6}>
            <RHFNumberInput
              name="percent_complete"
              label="Percent Complete (%)"
              required
              step="0.001"
              min={0}
              max={100}
            />
          </Col>
        )}
        <Col md={6}>
          <RHFNumberInput
            name="estimated_cost"
            label="Estimated Cost Override"
            step="0.001"
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditRevRecModal;
