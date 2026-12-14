'use client';

import React, { useCallback, useEffect, useMemo } from 'react';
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
import { hrEarlyPayoutCreateSchema } from '@/components/payroll/advance/earlyPayoutShared';
import { earlyPayoutApi } from '../utils/earlyPayoutApi';

export default function CreateEarlyPayoutModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
  formErrors = {},
  // { payrollRunId, employeeId, reason, remarks } — set when arriving from Salary Advance Management.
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
      employee: prefill?.employeeId ? String(prefill.employeeId) : '',
      reason: prefill?.reason || '',
      remarks: prefill?.remarks || '',
    }),
    [initialCompany, prefill]
  );

  const form = useForm({
    resolver: zodResolver(hrEarlyPayoutCreateSchema),
    defaultValues,
  });

  const { reset, setError, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedRun = useWatch({ control, name: 'payroll_run' });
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

  // Ensure a pre-filled employee from Salary Advance Management appears on page 1 even if paged
  const employeeUtilsApi = useCallback(
    async (params = {}) => {
      const res = await earlyPayoutApi.getUtils(params);
      const wantedId =
        prefill?.employeeId &&
        String(params.payroll_run_id || '') === String(prefill?.payrollRunId || '')
          ? String(prefill.employeeId)
          : '';
      if (
        wantedId &&
        params.employee === 'true' &&
        !params.employee_search &&
        (!params.employee_page || Number(params.employee_page) === 1) &&
        (!params.employees_page || Number(params.employees_page) === 1) &&
        Array.isArray(res?.employee?.results) &&
        !res.employee.results.some((item) => String(item.employee__employee_id) === wantedId)
      ) {
        const match = await earlyPayoutApi
          .getUtils({ ...params, employee_search: wantedId })
          .catch(() => null);
        const matchedRows = (match?.employee?.results || []).filter(
          (item) => String(item.employee__employee_id) === wantedId
        );
        if (matchedRows.length > 0) {
          return {
            ...res,
            employee: {
              ...res.employee,
              results: [...matchedRows, ...res.employee.results],
            },
          };
        }
      }
      return res;
    },
    [prefill?.employeeId, prefill?.payrollRunId]
  );

  const onFormSubmit = (values) => {
    const payload = {
      company_id: activeCompany,
      employee: values.employee,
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
          utilsApi={earlyPayoutApi.getUtils}
          companies={companies}
          wrapCol={true}
          col={12}
          resetFieldsOnChange={['payroll_run', 'employee']}
        />

        <Col md={6} {...subAnchor(guideId, 'field.payroll_run')}>
          <RHFDropdown
            name="payroll_run"
            type="payroll_run"
            utilsApi={earlyPayoutApi.getUtils}
            companyId={activeCompany}
            label="Approved Payroll Run"
            placeholder="Select Approved Payroll Run..."
            required
            resetFieldsOnChange={['employee']}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.employee')}>
          <RHFDropdown
            name="employee"
            type="payroll_run_employee"
            utilsApi={employeeUtilsApi}
            companyId={activeCompany}
            dependencies={watchedRun ? { payrollRunId: watchedRun } : {}}
            label="Eligible Employee"
            placeholder={watchedRun ? 'Select Employee...' : 'Select a payroll run first'}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.reason')}>
          <RHFTextarea
            name="reason"
            label="Reason for Early Payout"
            placeholder="Enter reason for early payout..."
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
