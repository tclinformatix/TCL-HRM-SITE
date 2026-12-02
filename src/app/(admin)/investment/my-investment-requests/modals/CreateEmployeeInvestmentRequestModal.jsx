'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  RHFDropdown,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFFileInput,
  showToast,
  zodResolver,
  applyServerErrors,
  subAnchor,
} from '@/core';
import { employeeInvestmentRequestApi } from '../utils/employeeInvestmentRequestApi';
import { myInvestmentRequestSchema } from '../config/form.config';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';

const getLocalTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDefaultValues = () => ({
  fiscal_year: String(new Date().getFullYear()),
  investment_type: '',
  investment_amount: '',
  investment_date: getLocalTodayDateString(),
  maturity_date: '',
  investment_description: '',
  investment_document: null,
});

export default function CreateEmployeeInvestmentRequestModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
  guideId = 'employee-investment-request.create',
}) {
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(myInvestmentRequestSchema),
    defaultValues: getDefaultValues(),
  });

  const { reset, setError } = form;

  useEffect(() => {
    if (show) {
      reset(getDefaultValues());
    }
  }, [show, reset]);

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
        const msg =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          err?.response?.data?.msg ||
          err?.message ||
          'Failed to submit investment request.';
        showToast(msg, 'danger');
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
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Fiscal Year */}
        <Col md={6} {...subAnchor(guideId, 'field.fiscal_year')}>
          <RHFDropdown
            name="fiscal_year"
            type="fiscal_year"
            label="Fiscal Year"
            placeholder="Select Fiscal Year..."
            required
          />
        </Col>

        {/* Investment Type */}
        <Col md={6} {...subAnchor(guideId, 'field.investment_type')}>
          <RHFDropdown
            name="investment_type"
            type="investment_type"
            utilsApi={employeeInvestmentRequestApi.getUtils}
            label="Investment Type"
            placeholder="Select Investment Type..."
            required
          />
        </Col>

        {/* Investment Amount */}
        <Col md={12} {...subAnchor(guideId, 'field.investment_amount')}>
          <RHFCurrencyInput
            name="investment_amount"
            label="Investment Amount"
            placeholder="Enter investment amount"
            required
          />
        </Col>

        {/* Investment Date */}
        <Col md={6} {...subAnchor(guideId, 'field.investment_date')}>
          <RHFDatePicker
            name="investment_date"
            label="Investment Date"
            required
          />
        </Col>

        {/* Maturity Date */}
        <Col md={6} {...subAnchor(guideId, 'field.maturity_date')}>
          <RHFDatePicker
            name="maturity_date"
            label="Maturity Date (Optional)"
          />
        </Col>

        {/* Investment Description */}
        <Col md={12} {...subAnchor(guideId, 'field.investment_description')}>
          <RHFTextarea
            name="investment_description"
            label="Investment Description (Optional)"
            placeholder="Provide investment details or remarks..."
            rows={3}
            maxLength={500}
          />
        </Col>

        {/* Supporting Document */}
        <Col md={12} {...subAnchor(guideId, 'field.investment_document')}>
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
