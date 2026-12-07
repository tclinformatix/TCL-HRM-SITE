'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFSwitch,
  RHFTextInput,
  zodResolver,
} from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import { batchApi } from '../utils/batchApi';
import {
  batchCreateSchema,
  batchEditSchema,
  getDefaultBatchValues,
  normalizeBatchPayload,
} from '../config/form.config';

export default function CreateBatchModal({
  show,
  onHide,
  record = null,
  batch = null,
  company = '',
  companyId = '',
  fixedItemId = null,
  initialFilters = {},
  onSubmit,
  submitting = false,
  guideId,
}) {
  const activeRecord = record || batch;
  const isEdit = Boolean(activeRecord?.id);
  const propCompany = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? batchEditSchema : batchCreateSchema),
    defaultValues: {
      ...getDefaultBatchValues(activeRecord, { fixedItemId, initialFilters }),
      _company: propCompany,
    },
  });

  const watchedCompany = form.watch('_company');
  const resolvedCompanyId = propCompany || watchedCompany || '';

  useEffect(() => {
    if (show) {
      form.reset({
        ...getDefaultBatchValues(activeRecord, { fixedItemId, initialFilters }),
        _company: propCompany,
      });
    }
  }, [show, activeRecord, fixedItemId, initialFilters, propCompany, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeBatchPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Batch: ${activeRecord?.batch_number || ''}` : 'Create Batch'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:box-minimalistic-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Batch'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !fixedItemId && !propCompany && (
          <RHFCompanyField
            name="_company"
            utilsApi={batchApi.getUtils}
            resetFieldsOnChange={['item']}
            required
          />
        )}
        {!isEdit && !fixedItemId && (
          <Col md={12}>
            <RHFDropdown
              name="item"
              type="erp_inv_item"
              label="Item"
              required
              utilsApi={batchApi.getUtils}
              companyId={resolvedCompanyId}
              disabled={submitting || !resolvedCompanyId}
            />
          </Col>
        )}

        {isEdit ? (
          <Col md={12}>
            <Form.Group>
              <Form.Label>Batch Number</Form.Label>
              <Form.Control
                type="text"
                value={activeRecord?.batch_number || ''}
                disabled
                className="bg-light font-monospace"
              />
            </Form.Group>
          </Col>
        ) : (
          <Col md={12}>
            <RHFTextInput
              control={form.control}
              name="batch_number"
              label="Batch Number"
              required
              placeholder="Enter batch number"
              disabled={submitting}
            />
          </Col>
        )}

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="manufacture_date"
            label="Manufacture Date"
            max={todayDhaka()}
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            control={form.control}
            name="expiry_date"
            label="Expiry Date"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            control={form.control}
            name="is_active"
            label="Is Active"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
