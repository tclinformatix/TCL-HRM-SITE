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
import StatusBadge from '@/components/ui/StatusBadge';
import DocumentDownloadButton from '@/components/ui/DocumentDownloadButton';
import { employeeInvestmentRequestApi } from '../utils/employeeInvestmentRequestApi';
import { myInvestmentRequestSchema } from '../schemas/myInvestmentRequestSchema';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

export default function EditEmployeeInvestmentRequestModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  record,
  companyId = '',
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const [fileError, setFileError] = useState('');

  const defaultValues = useMemo(
    () => ({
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
    resolver: zodResolver(myInvestmentRequestSchema),
    defaultValues,
  });

  const { setValue, reset, setError } = form;

  useEffect(() => {
    if (show && record) {
      setFileError('');
      reset({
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
    mutationFn: (formData) => employeeInvestmentRequestApi.update(record?.id, formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [MY_INVESTMENT_CONFIG.queryKey] });
      showToast('Investment request updated successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update investment request.', 'danger');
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
      title="Edit Investment Request"
      titleIcon="solar:wallet-money-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Update Request"
    >
      <Row className="g-3">
        {/* Status Banner */}
        <Col md={12}>
          <div className="p-2 px-3 rounded bg-light border d-flex align-items-center justify-content-between">
            <span className="fw-semibold text-dark fs-13">
              {record?.investment_type_display || 'Investment Request'}
            </span>
            <StatusBadge value={record?.declaration_status_display || record?.declaration_status} />
          </div>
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

        {/* Existing & New Supporting Document */}
        <Col md={12}>
          <Form.Group>
            <Form.Label className="fs-13 fw-semibold">
              Supporting Document
            </Form.Label>
            {record?.investment_document && (
              <div className="mb-2">
                <DocumentDownloadButton
                  fileUrl={record.investment_document}
                  fileName={`current_doc_${record?.fiscal_year || 'request'}_${record?.id || 'file'}`}
                  label="Download Current Document"
                />
              </div>
            )}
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
              Select a new file only if you wish to replace the current document (Max 10MB).
            </Form.Text>
          </Form.Group>
        </Col>
      </Row>
    </CrudModal>
  );
}
