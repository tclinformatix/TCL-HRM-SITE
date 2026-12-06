'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFCompanyField, RHFDropdown, RHFTextInput } from '@/core';
import { workTypeApi } from '../utils/workTypeApi';
import {
  workTypeCreateSchema,
  workTypeEditSchema,
  getDefaultWorkTypeValues,
  normalizeWorkTypePayload,
} from '../config/form.config';

export default function WorkTypeModal({
  show,
  onHide,
  record = null,
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(isEdit ? workTypeEditSchema : workTypeCreateSchema),
    defaultValues: getDefaultWorkTypeValues(record, companyId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultWorkTypeValues(record, companyId));
    }
  }, [show, record, companyId, form]);

  const watchedCompany = form.watch('company') || companyId;

  const handleValidSubmit = (values) => {
    const payload = normalizeWorkTypePayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const editProjectLabel = record?.project?.project_name
    ? `${record.project.project_name}${record.project.project_code ? ` (${record.project.project_code})` : ''}`
    : record?.project?.project_code || '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Work Type' : 'Create Work Type'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:layers-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Work Type'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit ? (
          <>
            <RHFCompanyField
              name="company"
              col={12}
              isEdit={true}
              record={record}
              companyName={record?.company?.company_name}
              utilsApi={workTypeApi.getUtils}
            />
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Project</Form.Label>
                <Form.Control value={editProjectLabel} disabled />
              </Form.Group>
            </Col>
          </>
        ) : (
          <>
            <RHFCompanyField
              name="company"
              col={12}
              utilsApi={workTypeApi.getUtils}
              resetFieldsOnChange={['project']}
              required
              disabled={submitting}
            />
            <Col md={12}>
              <RHFDropdown
                control={form.control}
                name="project"
                type="erp_pm_project"
                label="Project"
                required
                companyId={watchedCompany}
                utilsApi={workTypeApi.getUtils}
                disabled={submitting}
              />
            </Col>
          </>
        )}

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="work_type"
            label="Work Type Name"
            required
            placeholder="e.g. Civil Construction, Electrical Works"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
