'use client';

import React, { useEffect } from 'react';
import { Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFCompanyField, zodResolver } from '@/core';
import { editLoanTypeSchema, buildLoanTypePayload } from '../schemas/loanTypeSchema';
import { loanTypeApi } from '../utils/loanTypeApi';
import LoanTypeFormFields, { EMPTY_LOAN_TYPE_DEFAULTS } from '../components/LoanTypeFormFields';

const toFormValue = (val) => (val !== undefined && val !== null ? String(val) : '');

export default function EditLoanTypeModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(editLoanTypeSchema),
    defaultValues: EMPTY_LOAN_TYPE_DEFAULTS,
  });

  const { reset } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        company: record.company != null ? String(record.company) : '',
        loan_name: record.loan_name || '',
        max_loan_calculation_type: record.max_loan_calculation_type || 'FIXED',
        max_loan_amount: toFormValue(record.max_loan_amount),
        max_loan_percentage: toFormValue(record.max_loan_percentage),
        interest_rate: record.interest_rate != null ? Number(record.interest_rate) : 0,
        interest_method: record.interest_method || 'FLAT',
        max_repayment_period_months:
          record.max_repayment_period_months != null
            ? Number(record.max_repayment_period_months)
            : 12,
        repayment_type: record.repayment_type || 'MONTHLY',
        allow_multiple: Boolean(record.allow_multiple),
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        description: record.description || '',
      });
    }
  }, [show, record, reset]);

  const handleValidSubmit = (values) => {
    const payload = buildLoanTypePayload(values, { includeCompany: false });
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Loan Type"
      titleIcon="solar:pen-new-square-broken"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="g-3 mb-2">
        <RHFCompanyField
          name="company"
          isEdit
          record={record}
          utilsApi={loanTypeApi.getUtils}
        />
      </Row>
      <LoanTypeFormFields idPrefix="edit-loan-type" />
    </CrudModal>
  );
}
