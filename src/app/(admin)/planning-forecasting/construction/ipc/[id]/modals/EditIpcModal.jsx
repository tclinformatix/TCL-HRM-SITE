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
import { ipcApi } from '../../../utils/constructionApi';
import {
  buildIpcUpdatePayload,
  ipcEditSchema,
} from '../config/form.config';

const EditIpcModal = ({
  show = false,
  onHide = () => {},
  record = null,
  onSubmit,
  onSuccess,
  submitting = false,
}) => {
  const form = useForm({
    resolver: zodResolver(ipcEditSchema),
    defaultValues: {
      period_from: '',
      period_to: '',
      escalation_amount: '',
      vat_amount: '',
      tax_amount: '',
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
      escalation_amount:
        record.escalation_amount != null
          ? Number(record.escalation_amount).toFixed(3)
          : '',
      vat_amount:
        record.vat_amount != null ? Number(record.vat_amount).toFixed(3) : '',
      tax_amount:
        record.tax_amount != null ? Number(record.tax_amount).toFixed(3) : '',
    });
  }, [show, record, reset]);

  const handleValidSubmit = async (vals) => {
    const payload = buildIpcUpdatePayload(vals, record);
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      await ipcApi.update(record.id, payload);
      showToast('IPC updated successfully.', 'success');
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to update IPC.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit IPC — ${record?.ipc_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save Changes"
      submitting={Boolean(submitting || isSubmitting)}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFDatePicker name="period_from" label="Period From" />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="period_to" label="Period To" />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="escalation_amount"
            label="Escalation Value"
            step="0.001"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput name="vat_amount" label="VAT Value" step="0.001" />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="tax_amount"
            label="Withholding Tax"
            step="0.001"
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditIpcModal;
