'use client';

import React, { useEffect } from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { leaveBalanceApi } from '../utils/leaveBalanceApi';
import { bulkCarryForwardSchema } from '../config/form.config';
import { guideAnchor } from '@/guidance/anchor';

const getCurrentYear = () => new Date().getFullYear();

export default function BulkCarryForwardModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  preselectedCompany = '',
  preselectedYear = '',
  guideId = 'leave-balance.carry',
}) {
  const form = useForm({
    resolver: zodResolver(bulkCarryForwardSchema),
    defaultValues: {
      company_id: preselectedCompany || '',
      year: preselectedYear ? Number(preselectedYear) : getCurrentYear(),
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (show) {
      reset({
        company_id: preselectedCompany || '',
        year: preselectedYear ? Number(preselectedYear) : getCurrentYear(),
      });
    }
  }, [show, preselectedCompany, preselectedYear, reset]);

  const handleSubmit = (values) => {
    onSubmit?.(
      {
        company_id: Number(values.company_id),
        year: Number(values.year),
      },
      form
    );
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Bulk Carry Forward Leave Balances"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Execute Carry Forward"
      submitVariant="warning"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          <Alert variant="warning" className="border-warning border-opacity-25 fs-12 mb-0 d-flex gap-2">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0 mt-0.5" />
            <div>
              This will calculate and apply unused leave balances from the selected year to the subsequent year for all eligible employees in the company. Each leave type carries its Carry Forward (%) of the unused days (available less pending), rounded to the nearest whole day.
            </div>
          </Alert>
        </Col>

        <RHFCompanyField
          name="company_id"
          utilsApi={leaveBalanceApi.getUtils}
          required
          {...guideAnchor('leave-balance.carry.field.company')}
        />

        <Col md={12} {...guideAnchor('leave-balance.carry.field.year')}>
          <RHFDropdown
            name="year"
            type="year"
            label="From Year"
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
