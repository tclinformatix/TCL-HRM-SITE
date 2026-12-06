'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFTextInput,
  RHFMultiSelectDropdown,
  RHFSwitch,
  AppBadge,
  IconifyIcon,
  zodResolver,
  subAnchor,
} from '@/core';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import {
  createLayerSchema,
  LAYER_DEFAULT_VALUES,
  buildLayerCreatePayload,
} from '../config/form.config';

export default function CreateLayerModal({
  show,
  onHide,
  onSubmit,
  parentRecord,
  headerRecord,
  preselectedCompany,
  initialHeader,
  submitting = false,
  guideId,
}) {
  const engine = parentRecord || headerRecord || null;
  const resolvedEngineId = initialHeader ?? engine?.id ?? null;
  const resolvedCompanyId =
    preselectedCompany ??
    engine?.company_id ??
    (typeof engine?.company === 'object' ? engine?.company?.id : engine?.company) ??
    null;

  const form = useForm({
    resolver: zodResolver(createLayerSchema),
    defaultValues: LAYER_DEFAULT_VALUES,
  });

  useEffect(() => {
    if (show) {
      form.reset(LAYER_DEFAULT_VALUES);
    }
  }, [show, form]);

  const handleValidSubmit = async (values) => {
    const payload = buildLayerCreatePayload(values, resolvedEngineId);
    await onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Add Signatory Layer"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Create Layer"
      guideId={guideId}
    >
      {engine && (
        <div className="bg-light-subtle border rounded p-2 px-3 mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:shield-keyhole-broken" className="text-primary fs-18 flex-shrink-0" />
            <div className="min-w-0">
              <div className="fs-13 fw-semibold text-dark text-truncate">
                {engine.name}
              </div>
              <div className="fs-11 text-muted">
                Layer number is assigned automatically as the next step in the approval chain.
              </div>
            </div>
          </div>
          {engine.task_type && (
            <AppBadge variant="primary" size="sm">
              {engine.task_type}
            </AppBadge>
          )}
        </div>
      )}

      <Row className="g-3">
        <Col xs={12} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Layer Name"
            placeholder="e.g., Department Head Review, Finance Approval"
            required
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.signatories')}>
          <RHFMultiSelectDropdown
            name="signatories"
            type="employee"
            utilsApi={signatoryLayerApi.getUtils}
            companyId={resolvedCompanyId}
            label="Assigned Signatories"
            placeholder="Search and select employees..."
            required
            helperText="Any selected employee can act on behalf of this approval layer."
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.can_override')}>
          <RHFSwitch
            name="can_override"
            label="Allow Layer Override"
            description="Permits signatories in this layer to override lower approval layers."
            className="mb-0"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
