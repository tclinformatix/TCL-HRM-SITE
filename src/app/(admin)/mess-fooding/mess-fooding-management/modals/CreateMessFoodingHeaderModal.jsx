'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  zodResolver,
} from '@/core';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';
import { messFoodingHeaderSchema } from '../config/form.config';

export default function CreateMessFoodingHeaderModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(messFoodingHeaderSchema),
    defaultValues: {
      company: '',
      mess_fooding: '',
      pay_period: '',
    },
  });

  const { reset, watch } = form;
  const watchedCompany = watch('company');

  useEffect(() => {
    if (show) {
      reset({
        company: '',
        mess_fooding: '',
        pay_period: '',
      });
    }
  }, [show, reset]);

  const handleSubmit = (values) => {
    onSubmit?.(values);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Mess Fooding Header"
      icon="solar:clipboard-list-broken"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Header"
      submitIcon="solar:add-circle-broken"
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={messFoodingManagementApi.getUtils}
          resetFieldsOnChange={['mess_fooding', 'pay_period']}
          required
        />
        <Col md={12}>
          <RHFDropdown
            name="mess_fooding"
            type="mess_fooding"
            label="Mess Fooding Location"
            companyId={watchedCompany}
            utilsApi={messFoodingManagementApi.getUtils}
            required
            autoFetch
            disabled={!watchedCompany}
          />
        </Col>
        <Col md={12}>
          <RHFDropdown
            name="pay_period"
            type="pay_period"
            label="Pay Period"
            companyId={watchedCompany}
            utilsApi={messFoodingManagementApi.getUtils}
            required
            autoFetch
            disabled={!watchedCompany}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
