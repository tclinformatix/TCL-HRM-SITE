'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  StatusBadge,
  RHFDropdown,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFFileInput,
  DocumentDownloadButton,
  showToast,
  applyServerErrors,
  zodResolver,
  subAnchor,
} from '@/core';
import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';
import { editEmployeeInvestmentSchema } from '../config/form.config';
import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';

export default function EditEmployeeInvestmentManagementModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  record,
  submitting: parentSubmitting = false,
  onSuccess,
  guideId = 'employee-investment-management/detail.edit',
}) {
  const queryClient = useQueryClient();

  const defaultValues = useMemo(
    () => ({
      employee: record?.employee || '',
      fiscal_year: record?.fiscal_year ? String(record.fiscal_year) : '',
      investment_type: record?.investment_type || '',
      investment_amount: record?.investment_amount || '',
      investment_date: record?.investment_date || '',
      maturity_date: record?.maturity_date || '',
      investment_description: record?.investment_description || '',
      investment_document: null,
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editEmployeeInvestmentSchema),
    defaultValues,
  });

  const { reset, setError } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        employee: record?.employee || '',
        fiscal_year: record?.fiscal_year ? String(record.fiscal_year) : '',
        investment_type: record?.investment_type || '',
        investment_amount: record?.investment_amount || '',
        investment_date: record?.investment_date || '',
        maturity_date: record?.maturity_date || '',
        investment_description: record?.investment_description || '',
        investment_document: null,
      });
    }
  }, [show, record, reset]);

  const mutation = useMutation({
    mutationFn: (formData) => employeeInvestmentManagementApi.update(record?.id, formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_INVESTMENT_CONFIG.queryKey] });
      showToast('Investment record updated successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(
          err?.response?.data?.detail || err?.response?.data?.message || err?.message || 'Failed to update investment record.',
          'danger'
        );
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

  const employee = record?.employee_details || {};
  const fullName = employee.employee_full_name || employee.name || 'Employee';
  const employeeId = employee.employee_id;
  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Employee Investment"
      titleIcon="solar:wallet-money-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Update Investment"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Read-only Employee Summary Card */}
        <Col md={12}>
          <div className="p-2 px-3 rounded bg-body-tertiary border d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="min-w-0">
              <span className="fw-semibold text-body fs-13 d-block text-break">{fullName}</span>
              {employeeId && (
                <span className="text-muted fs-11 font-monospace">ID: {employeeId}</span>
              )}
            </div>
            <StatusBadge value={record?.declaration_status_display || record?.status_display} />
          </div>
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

        {/* Existing & New Supporting Document */}
        <Col md={12} {...subAnchor(guideId, 'field.investment_document')}>
          {record?.investment_document && (
            <div className="mb-2">
              <label className="form-label fs-13 fw-semibold d-block">Current Document</label>
              <DocumentDownloadButton
                fileUrl={record.investment_document}
                fileName={`investment_doc_${employeeId || 'doc'}_${record?.id || 'file'}`}
                label="Download Current Document"
              />
            </div>
          )}
          <RHFFileInput
            name="investment_document"
            label="Upload New Supporting Document"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            helperText="Select a new file only if you wish to replace the current document (Max 10MB)."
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
