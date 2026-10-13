'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFFileInput,
} from '@/components/form/rhf';
import { employeeInvestmentRequestApi } from '../utils/employeeInvestmentRequestApi';
import { myInvestmentRequestSchema } from '../schemas/myInvestmentRequestSchema';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

export default function CreateEmployeeInvestmentRequestModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companyId = '',
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const defaultValues = useMemo(
    () => ({
      fiscal_year: String(new Date().getFullYear()),
      investment_type: '',
      investment_amount: '',
      investment_date: new Date().toISOString().split('T')[0],
      maturity_date: '',
      investment_description: '',
      investment_document: null,
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(myInvestmentRequestSchema),
    defaultValues,
  });

  const { setValue, reset, setError } = form;

  useEffect(() => {
    if (show) {
      setFileError('');
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  const mutation = useMutation({
    mutationFn: (formData) => employeeInvestmentRequestApi.create(formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [MY_INVESTMENT_CONFIG.queryKey] });
      showToast('Investment request submitted successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to submit investment request.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const data = new FormData();
    data.append('fiscal_year', values.fiscal_year);
    data.append('investment_type', values.investment_type);
    data.append('investment_amount', String(values.investment_amount));
    data.append('investment_date', values.investment_date);

    if (values.maturity_date) {
      data.append('maturity_date', values.maturity_date);
    }
    if (values.investment_description?.trim()) {
      data.append('investment_description', values.investment_description.trim());
    }
    if (values.investment_document instanceof File) {
      data.append('investment_document', values.investment_document);
    }

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(data);
    } else {
      mutation.mutate(data);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Investment Request"
      titleIcon="solar:wallet-money-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Submit Request"
    >
      <Row className="g-3">
        {/* Fiscal Year */}
        <Col md={6}>
          <RHFDropdown
            name="fiscal_year"
            type="fiscal_year"
            label="Fiscal Year"
            placeholder="Select Fiscal Year..."
            required
          />
        </Col>

        {/* Investment Type */}
        <Col md={6}>
          <RHFDropdown
            name="investment_type"
            type="investment_type"
            utilsApi={employeeInvestmentRequestApi.getUtils}
            companyId={companyId}
            requiresCompany={false}
            label="Investment Type"
            placeholder="Select Investment Type..."
            required
          />
        </Col>

        {/* Investment Amount */}
        <Col md={12}>
          <RHFCurrencyInput
            name="investment_amount"
            label="Investment Amount"
            placeholder="Enter investment amount"
            required
          />
        </Col>

        {/* Investment Date */}
        <Col md={6}>
          <RHFDatePicker
            name="investment_date"
            label="Investment Date"
            required
          />
        </Col>

        {/* Maturity Date */}
        <Col md={6}>
          <RHFDatePicker
            name="maturity_date"
            label="Maturity Date (Optional)"
          />
        </Col>

        {/* Investment Description */}
        <Col md={12}>
          <RHFTextarea
            name="investment_description"
            label="Investment Description (Optional)"
            placeholder="Provide investment details or references..."
            rows={3}
            maxLength={500}
          />
        </Col>

        {/* Supporting Document */}
        <Col md={12}>
          <RHFFileInput
            name="investment_document"
            label="Supporting Document (Optional)"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            helperText="Accepted formats: PDF, DOC, DOCX, PNG, JPG (Max 10MB)"
            onChange={(file) => {
              if (file && file.size > 10 * 1024 * 1024) {
                showToast('File size must be less than 10MB.', 'danger');
              }
            }}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
