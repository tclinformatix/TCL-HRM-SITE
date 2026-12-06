'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFCompanyField, RHFTextInput } from '@/core';
import { uomApi } from '../utils/uomApi';
import {
  uomCreateSchema,
  uomEditSchema,
  getDefaultUomValues,
  normalizeUomPayload,
} from '../config/form.config';

export default function CreateUomModal({
  show,
  onHide,
  record = null,
  company = '',
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const resolvedCompanyId = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? uomEditSchema : uomCreateSchema),
    defaultValues: getDefaultUomValues(record, resolvedCompanyId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultUomValues(record, resolvedCompanyId));
    }
  }, [show, record, resolvedCompanyId, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeUomPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit UOM' : 'Create UOM'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:ruler-pen-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create UOM'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit ? (
          <RHFCompanyField
            name="company"
            col={12}
            isEdit={true}
            record={record}
            companyName={record?.company_name || record?.company?.company_name}
            utilsApi={uomApi.getUtils}
          />
        ) : (
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={uomApi.getUtils}
            required
            disabled={submitting}
          />
        )}

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="UOM Name"
            required
            placeholder="e.g. Kilogram"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="symbol"
            label="Symbol"
            required
            placeholder="e.g. KG"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
