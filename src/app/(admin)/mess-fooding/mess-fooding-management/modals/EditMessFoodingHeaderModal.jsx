'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  zodResolver,
} from '@/core';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';
import { editMessFoodingHeaderSchema } from '../config/form.config';

export default function EditMessFoodingHeaderModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const activeCompany = useMemo(
    () =>
      record?.pay_period_information?.company ??
      record?.company ??
      '',
    [record]
  );

  const activeMessFooding = useMemo(
    () =>
      record?.mess_fooding_information?.pk ??
      record?.mess_fooding_information?.id ??
      record?.mess_fooding ??
      '',
    [record]
  );

  const activePayPeriod = useMemo(
    () =>
      record?.pay_period_information?.id ??
      record?.pay_period ??
      '',
    [record]
  );

  const initialMessFoodingOption = useMemo(() => {
    const info = record?.mess_fooding_information;
    if (info && (info.pk || info.id)) {
      return {
        value: String(info.pk ?? info.id),
        label: info.location_name || `Location #${info.pk ?? info.id}`,
      };
    }
    return null;
  }, [record]);

  const initialPayPeriodOption = useMemo(() => {
    const info = record?.pay_period_information;
    if (info?.id) {
      return {
        value: String(info.id),
        label: info.period_name || `Period #${info.id}`,
      };
    }
    return null;
  }, [record]);

  const companyRecord = useMemo(
    () => ({
      company: activeCompany,
      company_name:
        record?.pay_period_information?.company_name ||
        record?.mess_fooding_information?.company_name ||
        record?.company_name ||
        '',
    }),
    [activeCompany, record]
  );

  const form = useForm({
    resolver: zodResolver(editMessFoodingHeaderSchema),
    defaultValues: {
      company: activeCompany ? String(activeCompany) : '',
      mess_fooding: activeMessFooding ? String(activeMessFooding) : '',
      pay_period: activePayPeriod ? String(activePayPeriod) : '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        company: activeCompany ? String(activeCompany) : '',
        mess_fooding: activeMessFooding ? String(activeMessFooding) : '',
        pay_period: activePayPeriod ? String(activePayPeriod) : '',
      });
    }
  }, [show, record, activeCompany, activeMessFooding, activePayPeriod, reset]);

  const handleSubmit = (values) => {
    onSubmit?.(
      {
        mess_fooding: values.mess_fooding,
        pay_period: values.pay_period,
      },
      form
    );
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Mess Fooding Header"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitDisabled={!activeCompany}
      submitLabel="Save Changes"
      submitIcon="solar:check-circle-broken"
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          label="Company"
          record={companyRecord}
          isEdit={true}
          utilsApi={messFoodingManagementApi.getUtils}
        />
        <Col md={12}>
          <RHFDropdown
            name="mess_fooding"
            type="mess_fooding"
            label="Mess Fooding Location"
            companyId={activeCompany}
            utilsApi={messFoodingManagementApi.getUtils}
            initialOption={initialMessFoodingOption}
            required
            autoFetch
            disabled={!activeCompany}
          />
        </Col>
        <Col md={12}>
          <RHFDropdown
            name="pay_period"
            type="pay_period"
            label="Pay Period"
            companyId={activeCompany}
            utilsApi={messFoodingManagementApi.getUtils}
            initialOption={initialPayPeriodOption}
            required
            autoFetch
            disabled={!activeCompany}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
