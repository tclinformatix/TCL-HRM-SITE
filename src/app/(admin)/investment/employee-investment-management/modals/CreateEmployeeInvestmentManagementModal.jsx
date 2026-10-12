'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
} from '@/components/form/rhf';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';
import { employeeInvestmentSchema } from '../schemas/employeeInvestmentSchema';
import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

export default function CreateEmployeeInvestmentManagementModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companies = [],
  companyId,
  preselectedCompany,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const [selectedCompany, setSelectedCompany] = useState(companyId || preselectedCompany || '');
  const [fileError, setFileError] = useState('');

  const activeCompany = selectedCompany || companyId || preselectedCompany;

  const defaultValues = useMemo(
    () => ({
      employee: '',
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
    resolver: zodResolver(employeeInvestmentSchema),
    defaultValues,
  });

  const { setValue, reset, setError } = form;

  useEffect(() => {
    if (show) {
      setSelectedCompany(companyId || preselectedCompany || '');
      setFileError('');
      reset(defaultValues);
    }
  }, [show, companyId, preselectedCompany, reset, defaultValues]);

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
        showToast(err.message || 'Failed to create employee investment.', 'danger');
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
    >
      <Row className="g-3">
        {/* Company Selector */}
        {companies.length > 0 && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={activeCompany}
              onChange={(e) => {
                const newCompany = e.target.value;
                setSelectedCompany(newCompany);
                setValue('employee', '');
              }}
              valueKey="id"
              labelKey="name"
              placeholder="Select Company"
            />
          </Col>
        )}

        {/* Employee Dropdown */}
        <Col md={12}>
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
            utilsApi={employeeInvestmentManagementApi.getUtils}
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
          <Form.Group>
            <Form.Label className="fs-13 fw-semibold">
              Supporting Document (Optional)
            </Form.Label>
            <input
              type="file"
              className={`form-control ${fileError ? 'is-invalid' : ''}`}
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                if (file && file.size > 10 * 1024 * 1024) {
                  setFileError('File size must be less than 10MB.');
                  setValue('investment_document', null);
                  return;
                }
                setFileError('');
                setValue('investment_document', file);
              }}
            />
            {fileError && <div className="invalid-feedback d-block">{fileError}</div>}
            <Form.Text className="text-muted fs-11">
              Accepted formats: PDF, DOC, DOCX, PNG, JPG (Max 10MB)
            </Form.Text>
          </Form.Group>
        </Col>
      </Row>
    </CrudModal>
  );
}
