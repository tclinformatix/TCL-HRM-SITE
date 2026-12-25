'use client';

import React, { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextarea,
  applyServerErrors,
  subAnchor,
  zodResolver,
} from '@/core';
import { myEarlyPayoutCreateSchema } from '@/components/payroll/advance/earlyPayoutShared';
import { myEarlyPayoutApi } from '../utils/myEarlyPayoutApi';

export default function CreateMyEarlyPayoutModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
  formErrors = {},
  // { payrollRunId, reason, remarks } — set when arriving from My Advances.
  prefill = null,
  guideId,
}) {
  const initialCompany = String(
    preselectedCompany || (companies[0]?.id ? companies[0].id : '')
  );

  const defaultValues = useMemo(
    () => ({
      company: initialCompany,
      payroll_run: prefill?.payrollRunId ? String(prefill.payrollRunId) : '',
      reason: prefill?.reason || '',
      remarks: prefill?.remarks || '',
    }),
    [initialCompany, prefill]
  );

  const form = useForm({
    resolver: zodResolver(myEarlyPayoutCreateSchema),
    defaultValues,
  });

  const { reset, setError, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const activeCompany = String(watchedCompany || initialCompany || '');

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, defaultValues, reset]);

  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const onFormSubmit = (values) => {
    const payload = {
      payroll_run: values.payroll_run,
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
    };
    if (typeof onSubmit === 'function') {
      onSubmit(payload, form);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Request Early Payout"
      titleIcon="solar:wallet-money-broken"
      size="lg"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel="Submit Request"
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          utilsApi={myEarlyPayoutApi.getUtils}
          companies={companies}
          wrapCol={true}
          col={12}
          resetFieldsOnChange={['payroll_run']}
        />

        <Col md={12} {...subAnchor(guideId, 'field.payroll_run')}>
          <RHFDropdown
            name="payroll_run"
            type="payroll_run"
            utilsApi={myEarlyPayoutApi.getUtils}
            companyId={activeCompany}
            label="Payroll Run (With Approved Balance)"
            placeholder="Select Payroll Run..."
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.reason')}>
          <RHFTextarea
            name="reason"
            label="Reason for Early Payout"
            placeholder="Enter reason for requesting early salary payout..."
            rows={3}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.remarks')}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            placeholder="Any additional notes or remarks..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
