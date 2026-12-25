'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
  subAnchor,
} from '@/core';

import { companyDepartmentTypeApi } from '../utils/companyDepartmentTypeApi';
import {
  departmentTypeSchema,
  editDepartmentTypeSchema,
  buildDepartmentTypePayload,
} from '../schemas/departmentTypeSchema';

export default function DepartmentTypeFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  defaultCompany = '',
  submitting = false,
  guideId,
}) {
  const schema = isEdit ? editDepartmentTypeSchema : departmentTypeSchema;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      department_type: '',
      description: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      reset({
        company: record.company ? String(record.company) : '',
        department_type: record.department_type || '',
        description: record.description || '',
      });
    } else {
      reset({
        company: defaultCompany ? String(defaultCompany) : '',
        department_type: '',
        description: '',
      });
    }
  }, [show, isEdit, record, defaultCompany, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildDepartmentTypePayload(values);
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Department Type' : 'Create Department Type'}
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Department Type'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12} {...subAnchor(guideId, 'field.company')}>
          <Row>
            <RHFCompanyField
              name="company"
              label="Affiliated Company"
              utilsApi={companyDepartmentTypeApi.getUtils}
              isEdit={false}
              required
              colProps={{ md: 12 }}
            />
          </Row>
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.department_type')}>
          <RHFTextInput
            name="department_type"
            label="Department Type Name"
            placeholder="e.g. Technical, Operations, Administrative, Executive"
            maxLength={100}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={4}
            placeholder="Brief description of what departments under this classification cover..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
