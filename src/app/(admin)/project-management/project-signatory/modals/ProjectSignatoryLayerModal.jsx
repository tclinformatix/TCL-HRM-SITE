'use client';

import { useEffect, useMemo } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFDropdown, RHFTextInput } from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import { projectSignatoryApi } from '../utils/projectSignatoryApi';
import {
  projectSignatoryCreateSchema,
  projectSignatoryEditSchema,
  getDefaultProjectSignatoryValues,
  normalizeProjectSignatoryPayload,
} from '../config/form.config';

export default function ProjectSignatoryLayerModal({
  show,
  onHide,
  record = null,
  companyId = '',
  projectCode = '',
  nextLayerNumber = 1,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(isEdit ? projectSignatoryEditSchema : projectSignatoryCreateSchema),
    defaultValues: getDefaultProjectSignatoryValues(record, projectCode),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultProjectSignatoryValues(record, projectCode));
    }
  }, [show, record, projectCode, form]);

  const initialSignatoryOptions = useMemo(() => {
    if (!Array.isArray(record?.signatories)) return [];
    return record.signatories.map((s) => ({
      value: String(s.employee_id || s.id || ''),
      label: s.employee_full_name
        ? `${s.employee_full_name} (${s.employee_id})`
        : String(s.employee_id || s.id || ''),
    }));
  }, [record?.signatories]);

  const handleValidSubmit = (values) => {
    const payload = normalizeProjectSignatoryPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const displayProject = isEdit
    ? record?.project_name
      ? `${record.project_name} (${record.project || ''})`
      : record?.project || '—'
    : projectCode || 'Select a Project in filters first';

  const displayLayerNum = isEdit ? `Layer ${record?.layer_number}` : `Layer ${nextLayerNumber}`;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Signatory Layer' : 'Create Signatory Layer'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:user-speak-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Update Layer' : 'Create Layer'}
      size="lg"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={8}>
          <Form.Group>
            <Form.Label className="fw-semibold fs-13">Project</Form.Label>
            <Form.Control value={displayProject} disabled />
          </Form.Group>
        </Col>

        <Col md={4}>
          <Form.Group>
            <Form.Label className="fw-semibold fs-13">Layer Sequence</Form.Label>
            <Form.Control value={displayLayerNum} disabled />
            <Form.Text className="text-muted">Layer 1 approves first.</Form.Text>
          </Form.Group>
        </Col>

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Layer Name"
            required
            placeholder="e.g. Project Engineer Review, Director Approval"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFDropdown
            control={form.control}
            name="signatories"
            type="erp_pm_signatory_employee"
            label="Signatories"
            required
            isMulti={true}
            companyId={companyId}
            utilsApi={projectSignatoryApi.getUtils}
            initialOptions={initialSignatoryOptions}
            placeholder="Search and select signatories…"
            disabled={submitting || !companyId}
          />
        </Col>
      </Row>

      {isEdit && (
        <InfoAlert variant="warning" icon="solar:danger-triangle-broken" className="mt-3 mb-0">
          <small>Changes to signatories may affect pending approval workflows.</small>
        </InfoAlert>
      )}
    </CrudModal>
  );
}
