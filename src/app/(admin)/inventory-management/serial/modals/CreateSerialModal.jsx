'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFCompanyField, RHFDropdown, RHFSwitch, RHFTextInput, zodResolver } from '@/core';
import { serialApi } from '../utils/serialApi';
import {
  serialCreateSchema,
  serialEditSchema,
  getDefaultSerialValues,
  normalizeSerialPayload,
} from '../config/form.config';

export default function CreateSerialModal({
  show,
  onHide,
  record = null,
  serial = null,
  company = '',
  companyId = '',
  fixedItemId = null,
  initialFilters = {},
  onSubmit,
  submitting = false,
  guideId,
}) {
  const activeRecord = record || serial;
  const isEdit = Boolean(activeRecord?.id);
  const propCompany = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? serialEditSchema : serialCreateSchema),
    defaultValues: {
      ...getDefaultSerialValues(activeRecord, { fixedItemId, initialFilters }),
      _company: propCompany,
    },
  });

  const watchedCompany = form.watch('_company');
  const resolvedCompanyId = propCompany || watchedCompany || '';

  useEffect(() => {
    if (show) {
      form.reset({
        ...getDefaultSerialValues(activeRecord, { fixedItemId, initialFilters }),
        _company: propCompany,
      });
    }
  }, [show, activeRecord, fixedItemId, initialFilters, propCompany, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeSerialPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Serial: ${activeRecord?.serial_no || ''}` : 'Create Serial Number'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:qr-code-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Serial'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !fixedItemId && !propCompany && (
          <RHFCompanyField
            name="_company"
            utilsApi={serialApi.getUtils}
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
              utilsApi={serialApi.getUtils}
              companyId={resolvedCompanyId}
              disabled={submitting || !resolvedCompanyId}
            />
          </Col>
        )}

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="serial_no"
            label="Serial Number"
            required
            placeholder="Enter unique serial number"
            disabled={submitting}
          />
        </Col>

        {isEdit && (
          <Col md={12}>
            <RHFDropdown
              name="status"
              type="erp_inv_serial_status"
              label="Status"
              required
              utilsApi={serialApi.getUtils}
              disabled={submitting}
            />
          </Col>
        )}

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
