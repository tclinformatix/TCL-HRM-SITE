'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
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
  editLayerSchema,
  LAYER_DEFAULT_VALUES,
  extractSignatoryIds,
  buildLayerUpdatePayload,
} from '../config/form.config';

export default function EditLayerModal({
  show,
  onHide,
  record,
  parentRecord,
  headerRecord,
  preselectedCompany,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const engine = parentRecord || headerRecord || null;
  const resolvedCompanyId =
    preselectedCompany ??
    engine?.company_id ??
    (typeof engine?.company === 'object' ? engine?.company?.id : engine?.company) ??
    null;

  // List serializer omits `can_override`; fetch full layer detail so we never silently reset it.
  const needsDetailFetch = Boolean(
    show && record?.id && record?.can_override === undefined
  );

  const { data: fetchedDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['erp-signatory-layer', 'edit-detail', record?.id],
    queryFn: () => signatoryLayerApi.getById(record.id),
    enabled: needsDetailFetch,
    staleTime: 0,
  });

  const activeRecord = fetchedDetail || record;

  const initialSelectedItems = useMemo(() => {
    const sigs = activeRecord?.signatories || [];
    if (!Array.isArray(sigs)) return [];
    return sigs.map((s) => ({
      id: String(s.employee_id || s.id),
      employee_id: s.employee_id || s.id,
      employee_full_name: s.employee_full_name || s.name || String(s.employee_id || s.id),
      name: s.employee_full_name || s.name || String(s.employee_id || s.id),
    }));
  }, [activeRecord]);

  const form = useForm({
    resolver: zodResolver(editLayerSchema),
    defaultValues: LAYER_DEFAULT_VALUES,
  });

  useEffect(() => {
    if (show && activeRecord && !detailLoading) {
      form.reset({
        name: activeRecord.name || '',
        signatories: extractSignatoryIds(activeRecord.signatories),
        can_override: Boolean(activeRecord.can_override),
      });
    }
  }, [show, activeRecord, detailLoading, form]);

  const handleValidSubmit = async (values) => {
    const payload = buildLayerUpdatePayload(values);
    await onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Signatory Layer"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      loading={detailLoading}
      loadingMessage="Loading layer details..."
      submitLabel="Save Changes"
      guideId={guideId}
    >
      {activeRecord && (
        <div className="bg-light-subtle border rounded p-2 px-3 mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-primary fs-18 flex-shrink-0" />
            <div className="min-w-0">
              <div className="fs-13 fw-semibold text-dark text-truncate">
                {activeRecord.engine_name || engine?.name || 'Signatory Engine'}
              </div>
              <div className="fs-11 text-muted">
                Layer order is fixed after creation to preserve approval sequence integrity.
              </div>
            </div>
          </div>
          {activeRecord.layer_number != null && (
            <AppBadge variant="primary" size="sm" pill>
              Layer {activeRecord.layer_number}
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
            initialSelectedItems={initialSelectedItems}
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
