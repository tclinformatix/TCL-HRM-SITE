'use client';

import React, { useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFNumberInput,
  RHFSwitch,
  RHFTextarea,
  zodResolver,
  subAnchor,
} from '@/core';

import { companyDesignationApi } from '../utils/companyDesignationApi';
import {
  designationSchema,
  editDesignationSchema,
  buildDesignationPayload,
} from '../schemas/designationSchema';

export default function CompanyDesignationFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  defaultCompany = '',
  submitting = false,
  guideId,
}) {
  const schema = isEdit ? editDesignationSchema : designationSchema;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      title: '',
      designation_weight: 0,
      is_management: false,
      is_executive: false,
      description: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      reset({
        company: record.company ? String(record.company) : '',
        title: record.title || '',
        designation_weight:
          record.designation_weight !== undefined && record.designation_weight !== null
            ? record.designation_weight
            : 0,
        is_management: Boolean(record.is_management),
        is_executive: Boolean(record.is_executive),
        description: record.description || '',
      });
    } else {
      reset({
        company: defaultCompany ? String(defaultCompany) : '',
        title: '',
        designation_weight: 0,
        is_management: false,
        is_executive: false,
        description: '',
      });
    }
  }, [show, isEdit, record, defaultCompany, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildDesignationPayload(values, { isEdit });
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Designation: ${record?.title || ''}` : 'Create Company Designation'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Designation'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={6} {...subAnchor(guideId, 'field.company')}>
          <Row>
            <RHFCompanyField
              name="company"
              label="Company"
              utilsApi={companyDesignationApi.getUtils}
              isEdit={isEdit}
              record={record}
              required
              colProps={{ md: 12 }}
            />
          </Row>
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.title')}>
          <RHFTextInput
            name="title"
            label="Designation Title"
            placeholder="e.g. Senior Software Engineer"
            maxLength={100}
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.designation_weight')}>
          <RHFNumberInput
            name="designation_weight"
            label="Hierarchy Weight"
            placeholder="0"
            min={0}
            step={1}
            integerOnly
            helperText="Higher weight represents higher organizational seniority (e.g., Lead = 10, Mid = 4, Junior = 1)."
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.roles')}>
          <Form.Group className="d-flex flex-column">
            <Form.Label className="fs-12 fw-semibold text-body-emphasis">Roles</Form.Label>
            <div className="d-flex align-items-center gap-4 pt-1 flex-wrap">
              <RHFSwitch name="is_management" label="Management Role" inline />
              <RHFSwitch name="is_executive" label="Executive Role" inline />
            </div>
          </Form.Group>
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description / Job Responsibilities"
            rows={3}
            placeholder="Enter designation responsibilities, qualifications, or organizational notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
