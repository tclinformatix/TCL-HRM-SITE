'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
} from '@/core';
import { itemApi } from '../utils/itemApi';
import {
  supplierLinkCreateSchema,
  supplierLinkEditSchema,
  normalizeSupplierLinkPayload,
} from '../config/form.config';

export default function SupplierLinkModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  editingRecord = null,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(editingRecord?.id);

  const form = useForm({
    resolver: zodResolver(isEdit ? supplierLinkEditSchema : supplierLinkCreateSchema),
    defaultValues: {
      supplier: '',
      supplier_sku: '',
      last_purchase_price: '',
      lead_time_days: '',
      is_preferred: false,
    },
  });

  useEffect(() => {
    if (show) {
      form.reset({
        supplier: editingRecord?.supplier ? String(editingRecord.supplier) : '',
        supplier_sku: editingRecord?.supplier_sku || '',
        last_purchase_price:
          editingRecord?.last_purchase_price !== null &&
          editingRecord?.last_purchase_price !== undefined
            ? String(editingRecord.last_purchase_price)
            : '',
        lead_time_days:
          editingRecord?.lead_time_days !== null && editingRecord?.lead_time_days !== undefined
            ? String(editingRecord.lead_time_days)
            : '',
        is_preferred: Boolean(editingRecord?.is_preferred),
      });
    }
  }, [show, editingRecord, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeSupplierLinkPayload(values, { editingRecord });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Linked Supplier' : 'Link Supplier'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:shop-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Link Supplier'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          {isEdit ? (
            <Form.Group>
              <Form.Label>Supplier</Form.Label>
              <Form.Control
                type="text"
                value={editingRecord?.supplier_name || ''}
                disabled
                className="bg-light fw-semibold"
              />
            </Form.Group>
          ) : (
            <RHFDropdown
              name="supplier"
              type="erp_inv_supplier"
              label="Supplier"
              required
              utilsApi={itemApi.getUtils}
              companyId={companyId}
              disabled={submitting || !companyId}
            />
          )}
        </Col>

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="supplier_sku"
            label="Supplier SKU"
            placeholder="e.g. SUP-SKU-001"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="last_purchase_price"
            label="Last Purchase Price"
            min={0}
            step="0.0001"
            placeholder="e.g. 150.00"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            control={form.control}
            name="lead_time_days"
            label="Lead Time (Days)"
            min={0}
            step={1}
            placeholder="e.g. 7"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            control={form.control}
            name="is_preferred"
            label="Is Preferred Supplier"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
