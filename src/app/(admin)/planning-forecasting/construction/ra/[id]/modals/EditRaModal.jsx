'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { raBillApi } from '../../../utils/constructionApi';
import { buildRaUpdatePayload, raEditSchema } from '../config/form.config';

const EditRaModal = ({
  show = false,
  onHide = () => {},
  record = null,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const form = useForm({
    resolver: zodResolver(raEditSchema),
    defaultValues: {
      period_from: '',
      period_to: '',
      gross_work_value: '',
      escalation_amount: '',
      material_recovery_amount: '',
      ait_amount: '',
      vat_amount: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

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
      period_from: record.period_from || '',
      period_to: record.period_to || '',
      gross_work_value:
        record.gross_work_value != null
          ? Number(record.gross_work_value).toFixed(3)
          : '',
      escalation_amount:
        record.escalation_amount != null
          ? Number(record.escalation_amount).toFixed(3)
          : '',
      material_recovery_amount:
        record.material_recovery_amount != null
          ? Number(record.material_recovery_amount).toFixed(3)
          : '',
      ait_amount:
        record.ait_amount != null ? Number(record.ait_amount).toFixed(3) : '',
      vat_amount:
        record.vat_amount != null ? Number(record.vat_amount).toFixed(3) : '',
    });
  }, [show, record, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildRaUpdatePayload(vals, record);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await raBillApi.update(record.id, payload);
      showToast('RA bill updated successfully.', 'success');
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to update RA bill.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit RA Bill — ${record?.ra_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save Changes"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFNumberInput
            name="gross_work_value"
            label="Gross Work Value"
            required
            step="0.001"
          />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="period_from" label="Period From" />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="period_to" label="Period To" />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="escalation_amount"
            label="Escalation Value"
            step="0.001"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="material_recovery_amount"
            label="Material Recovery"
            step="0.001"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="ait_amount"
            label="AIT (Withholding Tax)"
            step="0.001"
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput name="vat_amount" label="VAT Value" step="0.001" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditRaModal;
