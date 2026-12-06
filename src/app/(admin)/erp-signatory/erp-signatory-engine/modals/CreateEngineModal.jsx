'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  zodResolver,
  subAnchor,
} from '@/core';
import { signatoryEngineApi } from '../utils/signatoryEngineApi';
import {
  createEngineSchema,
  ENGINE_DEFAULT_VALUES,
  buildEngineCreatePayload,
} from '../config/form.config';
import EngineRulesFields from '../components/EngineRulesFields';

export default function CreateEngineModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(createEngineSchema),
    defaultValues: ENGINE_DEFAULT_VALUES,
  });

  useEffect(() => {
    if (show) {
      form.reset(ENGINE_DEFAULT_VALUES);
    }
  }, [show, form]);

  const handleValidSubmit = async (values) => {
    const payload = buildEngineCreatePayload(values);
    await onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Signatory Engine"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Create Engine"
      guideId={guideId}
    >
      <Row className="g-3 mb-3">
        <Col md={6} {...subAnchor(guideId, 'field.company')}>
          <RHFCompanyField
            name="company"
            utilsApi={signatoryEngineApi.getUtils}
            required
          />
        </Col>
        <Col md={6} {...subAnchor(guideId, 'field.task_content_type')}>
          <RHFDropdown
            name="task_type_selection"
            type="erp_signatory_content_type"
            utilsApi={signatoryEngineApi.getUtils}
            label="Task Type"
            placeholder="Select Task Type..."
            required
          />
        </Col>
        <Col xs={12} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Engine Name"
            placeholder="e.g., Purchase Order Approval Engine"
            required
          />
        </Col>
      </Row>

      <EngineRulesFields control={form.control} guideId={guideId} />
    </CrudModal>
  );
}
