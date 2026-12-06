'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFTextInput,
  AppBadge,
  IconifyIcon,
  zodResolver,
  subAnchor,
} from '@/core';
import { signatoryEngineApi } from '../utils/signatoryEngineApi';
import {
  editEngineSchema,
  ENGINE_DEFAULT_VALUES,
  mapEngineRecordToFormValues,
  buildEngineUpdatePayload,
} from '../config/form.config';
import EngineRulesFields from '../components/EngineRulesFields';

export default function EditEngineModal({
  show,
  onHide,
  record,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const needsDetailFetch = Boolean(
    show && record?.id && record?.is_active === undefined
  );

  const { data: fetchedDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['erp-signatory-engine', 'edit-detail', record?.id],
    queryFn: () => signatoryEngineApi.getById(record.id),
    enabled: needsDetailFetch,
    staleTime: 0,
  });

  const activeRecord = fetchedDetail || record;

  const form = useForm({
    resolver: zodResolver(editEngineSchema),
    defaultValues: ENGINE_DEFAULT_VALUES,
  });

  useEffect(() => {
    if (show && activeRecord && !detailLoading) {
      form.reset(mapEngineRecordToFormValues(activeRecord));
    }
  }, [show, activeRecord, detailLoading, form]);

  const handleValidSubmit = async (values) => {
    const payload = buildEngineUpdatePayload(values);
    await onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Signatory Engine"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      loading={detailLoading}
      loadingMessage="Loading engine configuration..."
      submitLabel="Save Changes"
      guideId={guideId}
    >
      {activeRecord && (
        <div className="bg-light-subtle border rounded p-2 px-3 mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:buildings-2-broken" className="text-primary fs-18 flex-shrink-0" />
            <div className="min-w-0">
              <div className="fs-13 fw-semibold text-dark text-truncate">
                {activeRecord.company_name || 'Company'}
              </div>
              <div className="fs-11 text-muted">
                Scope: {activeRecord.location_name || 'All Locations'} • Immutable after creation
              </div>
            </div>
          </div>
          {activeRecord.task_type && (
            <AppBadge variant="primary" size="sm">
              {activeRecord.task_type}
            </AppBadge>
          )}
        </div>
      )}

      <Row className="g-3 mb-3">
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
