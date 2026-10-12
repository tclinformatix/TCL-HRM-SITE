'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Card } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';

import CrudModal from '@/components/crud/CrudModal';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import {
  RHFCurrencyInput,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
} from '@/components/form/rhf';
import { editLoanSchema } from '../schemas/loanSchema';
import { loanApi } from '../utils/loanApi';
import { formatCurrency } from '@/utils/numberFormatter';
import { applyServerErrors } from '@/utils/applyServerErrors';

export default function EditLoanModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId,
  preselectedCompany = '',
  submitting = false,
  formErrors = {},
  record = null,
}) {
  const activeCompany =
    record?.company_id || record?.company || companyId || preselectedCompany || '';

  const [selectedLoanTypeInfo, setSelectedLoanTypeInfo] = useState(null);

  const defaultValues = useMemo(
    () => ({
      employee: record?.employee ? String(record.employee) : '',
      loan_type: record?.loan_type ? String(record.loan_type) : '',
      loan_amount: record?.loan_amount || '',
      loan_date: record?.loan_date || '',
      total_installments: record?.total_installments || '',
      interest_rate: record?.interest_rate ?? 0,
      remarks: record?.remarks || '',
      repayment_start_date: record?.repayment_start_date || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editLoanSchema),
    defaultValues,
  });

  const {
    setValue,
    reset,
    setError,
    control,
    formState: { errors },
  } = form;

  const watchedLoanType = useWatch({ control, name: 'loan_type' });
  const watchedLoanAmount = useWatch({ control, name: 'loan_amount' });
  const watchedInstallments = useWatch({ control, name: 'total_installments' });
  const watchedInterestRate = useWatch({ control, name: 'interest_rate' });

  // Sync form when record arrives or modal opens
  useEffect(() => {
    if (show && record) {
      reset({
        employee: record.employee ? String(record.employee) : '',
        loan_type: record.loan_type ? String(record.loan_type) : '',
        loan_amount: record.loan_amount || '',
        loan_date: record.loan_date || '',
        total_installments: record.total_installments || '',
        interest_rate: record.interest_rate ?? 0,
        remarks: record.remarks || '',
        repayment_start_date: record.repayment_start_date || '',
      });
      setSelectedLoanTypeInfo(null);
    }
  }, [show, record, reset]);

  // Apply server errors
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  // Handle loan type change
  const handleLoanTypeChange = (val, opt) => {
    setValue('loan_type', val, { shouldValidate: true });
    const raw = opt?.raw || null;
    setSelectedLoanTypeInfo(raw);

    const rate = raw?.interest_rate !== undefined ? Number(raw.interest_rate) : 0;
    setValue('interest_rate', rate, { shouldValidate: true });
  };

  // Ceiling errors
  const ceilingErrors = useMemo(() => {
    const errs = {};
    if (selectedLoanTypeInfo) {
      if (watchedLoanAmount) {
        const amt = parseFloat(watchedLoanAmount);
        const maxAmt = parseFloat(selectedLoanTypeInfo.max_loan_amount);
        if (!isNaN(amt) && !isNaN(maxAmt) && amt > maxAmt) {
          errs.loan_amount = `Loan amount cannot exceed the maximum allowed: ${formatCurrency(maxAmt)}`;
        }
      }
      if (watchedInstallments) {
        const inst = parseInt(watchedInstallments, 10);
        const maxMonths = parseInt(selectedLoanTypeInfo.max_repayment_period_months, 10);
        if (!isNaN(inst) && !isNaN(maxMonths) && inst > maxMonths) {
          errs.total_installments = `Total installments cannot exceed maximum allowed: ${maxMonths} months`;
        }
      }
    }
    return errs;
  }, [selectedLoanTypeInfo, watchedLoanAmount, watchedInstallments]);

  // Estimate monthly installment
  const estimatedInstallment = useMemo(() => {
    const amt = parseFloat(watchedLoanAmount);
    const inst = parseInt(watchedInstallments, 10);
    const rate = parseFloat(watchedInterestRate) || 0;
    if (!isNaN(amt) && !isNaN(inst) && inst > 0 && amt > 0) {
      const totalAmt = amt * (1 + rate / 100);
      return (totalAmt / inst).toFixed(2);
    }
    return null;
  }, [watchedLoanAmount, watchedInstallments, watchedInterestRate]);

  const handleSubmit = (values) => {
    if (ceilingErrors.loan_amount) {
      setError('loan_amount', { message: ceilingErrors.loan_amount });
      return;
    }
    if (ceilingErrors.total_installments) {
      setError('total_installments', { message: ceilingErrors.total_installments });
      return;
    }

    const payload = {
      loan_type: Number(values.loan_type),
      loan_amount: String(values.loan_amount),
      loan_date: values.loan_date,
      total_installments: Number(values.total_installments),
      interest_rate: Number(values.interest_rate || 0),
      remarks: values.remarks || '',
      repayment_start_date: values.repayment_start_date || null,
    };

    onSubmit(payload);
  };

  const employeeName =
    record?.employee_details?.employee_full_name || record?.employee_name || '—';
  const employeeIdStr =
    record?.employee_details?.employee_id || record?.employee || '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Loan Request"
      titleIcon="solar:pen-new-square-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Update Loan"
    >
      <Row className="g-3">
        {/* Fixed Employee Display */}
        <Col md={12}>
          <Form.Group>
            <Form.Label>Employee</Form.Label>
            <Form.Control
              type="text"
              value={`${employeeName} (${employeeIdStr})`}
              disabled
              className="bg-light fw-medium"
            />
          </Form.Group>
        </Col>

        {/* Loan Type Dropdown */}
        <Col md={12}>
          <Form.Group>
            <Form.Label>
              Loan Type <span className="text-danger">*</span>
            </Form.Label>
            <GlobalDropdown
              type="loan_type"
              utilsApi={loanApi.getUtils}
              companyId={activeCompany}
              value={watchedLoanType}
              onChange={handleLoanTypeChange}
              placeholder="Select Loan Type..."
              isInvalid={Boolean(errors.loan_type)}
            />
            {errors.loan_type && (
              <div className="text-danger mt-1 small fw-semibold">
                {errors.loan_type.message}
              </div>
            )}
          </Form.Group>
        </Col>

        {/* Loan Type Parameter Reference Card */}
        {selectedLoanTypeInfo && (
          <Col md={12}>
            <Card className="border border-info bg-light bg-opacity-25 mb-1">
              <Card.Body className="py-2 px-3">
                <h6 className="text-info fw-bold mb-1 fs-12 text-uppercase">
                  Loan Type Reference Parameters:
                </h6>
                <Row className="g-2 text-dark fs-12">
                  <Col md={3}>
                    <strong>Max Loan Amount:</strong>
                    <br />
                    {formatCurrency(selectedLoanTypeInfo.max_loan_amount)}
                  </Col>
                  <Col md={3}>
                    <strong>Max Period:</strong>
                    <br />
                    {selectedLoanTypeInfo.max_repayment_period_months} months
                  </Col>
                  <Col md={3}>
                    <strong>Interest Rate:</strong>
                    <br />
                    {selectedLoanTypeInfo.interest_rate}%
                  </Col>
                  <Col md={3}>
                    <strong>Repayment Type:</strong>
                    <br />
                    {selectedLoanTypeInfo.repayment_type || 'Monthly'}
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Loan Amount */}
        <Col md={6}>
          <RHFCurrencyInput
            name="loan_amount"
            label="Loan Amount"
            currency="৳"
            placeholder="0.00"
            required
            helperText={ceilingErrors.loan_amount}
          />
        </Col>

        {/* Loan Date */}
        <Col md={6}>
          <RHFDatePicker
            name="loan_date"
            label="Loan Date"
            required
          />
        </Col>

        {/* Total Installments */}
        <Col md={6}>
          <RHFNumberInput
            name="total_installments"
            label="Total Installments (Months)"
            placeholder="e.g. 12"
            min={1}
            max={360}
            required
            helperText={
              ceilingErrors.total_installments ||
              (estimatedInstallment ? `Estimated Installment: ৳${estimatedInstallment} / month` : undefined)
            }
          />
        </Col>

        {/* Repayment Start Date */}
        <Col md={6}>
          <RHFDatePicker
            name="repayment_start_date"
            label="Repayment Start Date"
            required
          />
        </Col>

        {/* Interest Rate */}
        <Col md={6}>
          <Form.Group>
            <Form.Label>Interest Rate (%)</Form.Label>
            <Form.Control
              type="number"
              value={watchedInterestRate ?? 0}
              disabled
              className="bg-light"
            />
            <Form.Text className="text-muted">
              Pre-configured by selected loan type
            </Form.Text>
          </Form.Group>
        </Col>

        {/* Remarks */}
        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks / Purpose"
            rows={3}
            placeholder="Add notes or specify the purpose..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
