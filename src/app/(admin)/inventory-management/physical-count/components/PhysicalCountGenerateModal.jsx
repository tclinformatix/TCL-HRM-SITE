'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDatePicker,
  RHFDropdown,
  zodResolver,
} from '@/core';
import { physicalCountApi } from '../../stock-adjustment/utils/physicalCountApi';
import { GENERATE_ADJUSTMENT_SCHEMA } from '../config/form.config';

export function PhysicalCountGenerateModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(GENERATE_ADJUSTMENT_SCHEMA),
    defaultValues: {
      cost_center_id: '',
      adjustment_date: new Date().toISOString().split('T')[0],
    },
  });

  useEffect(() => {
    if (show) {
      form.reset({
        cost_center_id: '',
        adjustment_date: new Date().toISOString().split('T')[0],
      });
    }
  }, [show, form]);

  const handleFormSubmit = async (values) => {
    await onSubmit?.({
      cost_center_id: values.cost_center_id || undefined,
      adjustment_date: values.adjustment_date || undefined,
    });
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Generate Stock Adjustment"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitVariant="success"
      submitLabel="Generate"
      submittingLabel="Generating…"
    >
      <p className="text-muted fs-13 mb-3">
        This action will spawn a draft Stock Adjustment representing the variances computed in this
        Physical Count sheet.
      </p>
      <Row className="gy-3">
        <Col xs={12}>
          <RHFDropdown
            name="cost_center_id"
            type="erp_inv_pc_cost_center"
            utilsApi={physicalCountApi.getUtils}
            companyId={companyId}
            label="Cost Center (Optional)"
            disabled={!companyId}
          />
        </Col>
        <Col xs={12}>
          <RHFDatePicker
            name="adjustment_date"
            label="Adjustment Date"
            required
            max={new Date().toISOString().split('T')[0]}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default PhysicalCountGenerateModal;
