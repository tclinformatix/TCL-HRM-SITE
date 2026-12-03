'use client';

import React, { useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFTextInput, RHFTextarea, zodResolver } from '@/core';
import {
  editPayrollRunSchema,
  toEditPayrollRunPayload,
} from '../schemas/payrollRunSchema';

export const EditPayrollRunModal = ({
  show,
  onHide,
  onSubmit,
  initialData,
  submitting = false,
}) => {
  const {
    control,
    reset,
    handleSubmit,
    formState: { isValid },
  } = useForm({
    resolver: zodResolver(editPayrollRunSchema),
    mode: 'onChange',
    defaultValues: {
      run_name: initialData?.run_name || '',
      notes: initialData?.notes || '',
    },
  });

  useEffect(() => {
    if (show && initialData) {
      reset({
        run_name: initialData.run_name || '',
        notes: initialData.notes || '',
      });
    }
  }, [show, initialData, reset]);

  const handleFormSubmit = handleSubmit((values) => {
    onSubmit(toEditPayrollRunPayload(values, initialData));
  });

  const locationsDisplay =
    initialData?.location_names ||
    initialData?.locations?.map((l) => l.name || l.location_name).filter(Boolean).join(', ') ||
    '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Payroll Run"
      size="lg"
      onSubmit={handleFormSubmit}
      submitLabel="Save Changes"
      submitting={submitting}
      submitDisabled={!isValid || submitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Group>
            <Form.Label className="fw-semibold mb-1">Company</Form.Label>
            <Form.Control type="text" value={initialData?.company_name || ''} disabled />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label className="fw-semibold mb-1">Pay Period</Form.Label>
            <Form.Control type="text" value={initialData?.pay_period_name || ''} disabled />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label className="fw-semibold mb-1">Locations</Form.Label>
            <Form.Control type="text" value={locationsDisplay} disabled />
          </Form.Group>
        </Col>

        <Col md={12}>
          <RHFTextInput
            name="run_name"
            control={control}
            label="Run Name"
            required
            placeholder="Enter payroll run name"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="notes"
            control={control}
            label="Notes"
            rows={3}
            placeholder="Enter any notes (optional)"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditPayrollRunModal;
