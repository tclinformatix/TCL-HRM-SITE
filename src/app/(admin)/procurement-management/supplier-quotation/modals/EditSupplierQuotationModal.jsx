'use client';

import { useCallback, useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFNumberInput, zodResolver } from '@/core';
import {
  SUPPLIER_QUOTATION_HEADER_SCHEMA,
  toSqHeaderPayload,
} from '../config/form.config';

export function EditSupplierQuotationModal({
  show = false,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(SUPPLIER_QUOTATION_HEADER_SCHEMA),
    defaultValues: {
      vat_percentage: '0.000',
      ait_percentage: '0.000',
      discount: '0.000',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show || !record) return;
    reset({
      vat_percentage: String(record.value_added_tax_percentage ?? '0'),
      ait_percentage: String(record.advance_income_tax_percentage ?? '0'),
      discount: String(record.discount_amount ?? '0'),
    });
  }, [show, record, reset]);

  const handleFormSubmit = useCallback(
    async (values) => {
      const payload = toSqHeaderPayload(values);
      return onSubmit?.(payload, form);
    },
    [onSubmit, form]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Update Quotation Taxes & Discount${
        record?.quotation_no ? `: ${record.quotation_no}` : ''
      }`}
      icon="solar:pen-2-broken"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFNumberInput
            name="vat_percentage"
            label="VAT %"
            step="0.001"
            min="0"
            max="100"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="ait_percentage"
            label="AIT %"
            step="0.001"
            min="0"
            max="100"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="discount"
            label="Discount Amount"
            step="0.001"
            min="0"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default EditSupplierQuotationModal;
