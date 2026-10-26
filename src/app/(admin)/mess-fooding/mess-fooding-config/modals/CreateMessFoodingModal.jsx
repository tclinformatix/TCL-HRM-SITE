'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  zodResolver,
} from '@/core';
import { messFoodingApi } from '../utils/messFoodingApi';
import { messFoodingSchema } from '../config/form.config';

export default function CreateMessFoodingModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const defaultValues = useMemo(
    () => ({
      company: '',
      location: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(messFoodingSchema),
    defaultValues,
  });

  const { reset, watch } = form;
  const watchedCompany = watch('company');

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  const handleSubmit = (values) => {
    const payload = {
      company: Number(values.company),
      location: Number(values.location),
    };

    onSubmit?.(payload);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Mess Fooding Config"
      icon="solar:tuning-square-2-broken"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Config"
      submitIcon="solar:add-circle-broken"
    >
      <Row className="g-3">
        {/* Company Selector (autonomously handled via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          label="Company"
          placeholder="Select Company"
          utilsApi={messFoodingApi.getUtils}
          resetFieldsOnChange={['location']}
          required
        />

        {/* Location Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="location"
            type="location"
            label="Location"
            companyId={watchedCompany}
            utilsApi={messFoodingApi.getUtils}
            required
            autoFetch
            disabled={!watchedCompany}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
