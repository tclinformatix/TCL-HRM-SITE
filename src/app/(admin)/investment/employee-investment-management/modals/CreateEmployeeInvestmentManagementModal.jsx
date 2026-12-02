'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFFileInput,
  showToast,
  applyServerErrors,
  zodResolver,
  subAnchor,
} from '@/core';
import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';
import { employeeInvestmentSchema } from '../config/form.config';
import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';

export default function CreateEmployeeInvestmentManagementModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companyId = '',
  submitting: parentSubmitting = false,
  onSuccess,
  guideId = 'employee-investment-management.create',
}) {
  const queryClient = useQueryClient();
  const [selectedCompany, setSelectedCompany] = useState(companyId || '');

  useEffect(() => {
    if (companyId) {
      setSelectedCompany(companyId);
    }
  }, [companyId]);

  const activeCompany = selectedCompany || companyId;

  const defaultValues = useMemo(
    () => ({
      company: companyId || '',
      employee: '',
      fiscal_year: String(new Date().getFullYear()),
      investment_type: '',
      investment_amount: '',
      investment_date: new Date().toISOString().split('T')[0],
      maturity_date: '',
      investment_description: '',
      investment_document: null,
    }),
    [companyId]
  );

  const form = useForm({
    resolver: zodResolver(employeeInvestmentSchema),
    defaultValues,
  });

  const { setValue, reset, setError } = form;

  useEffect(() => {
    if (show) {
      setSelectedCompany(companyId || '');
      reset(defaultValues);
    }
  }, [show, companyId, reset, defaultValues]);

  const mutation = useMutation({
    mutationFn: (formData) => employeeInvestmentManagementApi.create(formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_INVESTMENT_CONFIG.queryKey] });
      showToast('Employee investment declared successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(
          err?.response?.data?.detail || err?.response?.data?.message || err?.message || 'Failed to create employee investment.',
          'danger'
        );
      }
    },
  });

  const handleSubmit = (values) => {
    const data = new FormData();
    data.append('employee', values.employee);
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
      title="Create Employee Investment"
      titleIcon="solar:wallet-money-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Save Investment"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Universal Company Field */}
        <RHFCompanyField
          name="company"
          utilsApi={employeeInvestmentManagementApi.getUtils}
          onValueChange={(newCompany) => {
            setSelectedCompany(newCompany);
            setValue('employee', '');
          }}
          required
          {...subAnchor(guideId, 'field.company')}
        />

        {/* Employee Dropdown */}
        <Col md={12} {...subAnchor(guideId, 'field.employee')}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={employeeInvestmentManagementApi.getUtils}
            companyId={activeCompany}
            placeholder="Search & Select Employee by Name or ID..."
            required
            disabled={!activeCompany}
          />
        </Col>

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
            utilsApi={employeeInvestmentManagementApi.getUtils}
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
            placeholder="Provide investment details or references..."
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
