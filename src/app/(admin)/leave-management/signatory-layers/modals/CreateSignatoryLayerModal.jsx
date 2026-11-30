'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFMultiSelectDropdown,
  zodResolver,
} from '@/core';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import { signatoryLayerSchema } from '../config/form.config';
import { guideAnchor } from '@/guidance/anchor';

/**
 * CreateSignatoryLayerModal
 * Autonomous modal for creating a new leave signatory layer.
 */
export default function CreateSignatoryLayerModal({
  show,
  onHide,
  onSubmit,
  preselectedCompany = '',
  preselectedLocation = '',
  preselectedPolicy = '',
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(signatoryLayerSchema),
    defaultValues: {
      company: preselectedCompany ? String(preselectedCompany) : '',
      company_leave_policy: preselectedPolicy ? String(preselectedPolicy) : '',
      signatory_location: preselectedLocation ? String(preselectedLocation) : '',
      signatory_department: '',
      signatories: [],
    },
  });

  const { reset, setValue, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedLocation = useWatch({ control, name: 'signatory_location' });

  useEffect(() => {
    if (show) {
      reset({
        company: preselectedCompany ? String(preselectedCompany) : '',
        company_leave_policy: preselectedPolicy ? String(preselectedPolicy) : '',
        signatory_location: preselectedLocation ? String(preselectedLocation) : '',
        signatory_department: '',
        signatories: [],
      });
    }
  }, [show, reset, preselectedCompany, preselectedLocation, preselectedPolicy]);

  const handleCompanyChange = () => {
    setValue('company_leave_policy', '');
    setValue('signatory_location', '');
    setValue('signatory_department', '');
    setValue('signatories', []);
  };

  const handleLocationChange = () => {
    setValue('signatory_department', '');
  };

  const handleSubmit = (values) => {
    const payload = {
      company: parseInt(values.company, 10),
      company_leave_policy: parseInt(values.company_leave_policy, 10),
      signatory_location: parseInt(values.signatory_location, 10),
      signatories: (values.signatories || [])
        .map((id) => String(id).trim())
        .filter(Boolean),
    };
    if (values.signatory_department !== '' && values.signatory_department !== null && values.signatory_department !== undefined) {
      payload.signatory_department = parseInt(values.signatory_department, 10);
    }
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Signatory Layer"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Layer"
      guideId="leave-signatory-layers.create"
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          utilsApi={signatoryLayerApi.getUtils}
          onValueChange={handleCompanyChange}
          required
          {...guideAnchor('leave-signatory-layers.create.field.company')}
        />

        <Col md={6} {...guideAnchor('leave-signatory-layers.create.field.company_leave_policy')}>
          <RHFDropdown
            name="company_leave_policy"
            type="leave_policy"
            label="Leave Policy"
            companyId={watchedCompany}
            utilsApi={signatoryLayerApi.getUtils}
            required
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={6} {...guideAnchor('leave-signatory-layers.create.field.signatory_location')}>
          <RHFDropdown
            name="signatory_location"
            type="location"
            label="Signatory Location"
            companyId={watchedCompany}
            utilsApi={signatoryLayerApi.getUtils}
            onValueChange={handleLocationChange}
            required
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={12} {...guideAnchor('leave-signatory-layers.create.field.signatory_department')}>
          <RHFDropdown
            name="signatory_department"
            type="department"
            label="Signatory Department (Optional)"
            placeholder="All Departments"
            companyId={watchedCompany}
            dependencies={{ locationId: watchedLocation }}
            utilsApi={signatoryLayerApi.getUtils}
            disabled={!watchedCompany}
            isClearable
          />
        </Col>

        <Col md={12} {...guideAnchor('leave-signatory-layers.create.field.signatories')}>
          <RHFMultiSelectDropdown
            name="signatories"
            type="employee"
            label="Signatories"
            placeholder="Search and select one or more signatory employees..."
            companyId={watchedCompany}
            reloadKey={watchedCompany}
            utilsApi={signatoryLayerApi.getUtils}
            required
            disabled={!watchedCompany}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
