'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFCompanyField, RHFTextInput } from '@/core';
import { projectTypeApi } from '../utils/projectTypeApi';
import {
  projectTypeCreateSchema,
  projectTypeEditSchema,
  getDefaultProjectTypeValues,
  normalizeProjectTypePayload,
} from '../config/form.config';

export default function ProjectTypeModal({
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
    resolver: zodResolver(isEdit ? projectTypeEditSchema : projectTypeCreateSchema),
    defaultValues: getDefaultProjectTypeValues(record, companyId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultProjectTypeValues(record, companyId));
    }
  }, [show, record, companyId, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeProjectTypePayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Project Type' : 'Create Project Type'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:folder-with-files-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Project Type'}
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
            companyName={record?.company?.company_name}
            utilsApi={projectTypeApi.getUtils}
          />
        ) : (
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={projectTypeApi.getUtils}
            required
            disabled={submitting}
          />
        )}

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="type_name"
            label="Type Name"
            required
            placeholder="e.g. Residential, Commercial, Infrastructure"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
