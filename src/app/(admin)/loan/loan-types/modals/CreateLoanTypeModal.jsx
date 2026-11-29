'use client';

import React, { useEffect } from 'react';
import { Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFCompanyField, zodResolver } from '@/core';
import { loanTypeSchema, buildLoanTypePayload } from '../schemas/loanTypeSchema';
import { loanTypeApi } from '../utils/loanTypeApi';
import LoanTypeFormFields, { EMPTY_LOAN_TYPE_DEFAULTS } from '../components/LoanTypeFormFields';

export default function CreateLoanTypeModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(loanTypeSchema),
    defaultValues: EMPTY_LOAN_TYPE_DEFAULTS,
  });

  const { reset } = form;

  useEffect(() => {
    if (show) {
      reset(EMPTY_LOAN_TYPE_DEFAULTS);
    }
  }, [show, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildLoanTypePayload(values, { includeCompany: true });
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Loan Type"
      titleIcon="solar:add-circle-broken"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Create Loan Type"
      guideId={guideId}
    >
      <Row className="g-3 mb-2">
        <RHFCompanyField name="company" utilsApi={loanTypeApi.getUtils} required />
      </Row>
      <LoanTypeFormFields idPrefix="create-loan-type" />
    </CrudModal>
  );
}
