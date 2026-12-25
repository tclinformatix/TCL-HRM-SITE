'use client';

import React, { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFDropdown, showToast, zodResolver } from '@/core';
import { payrollRecordApi } from '../utils/payrollRecordApi';
import { exportPayrollSchema } from '../schemas/payrollRecordSchema';

const STATEMENT_ELIGIBLE_STATUSES = new Set(['APPROVED', 'PAID', 'FINALIZED']);

export default function ExportPayrollRecordModal({
  show,
  onHide,
  payrollRun = null,
  canExport = false,
}) {
  const canStatement = STATEMENT_ELIGIBLE_STATUSES.has(payrollRun?.status);

  const exportTypeOptions = useMemo(
    () => [
      { value: 'summary', label: 'Payroll Summary' },
      ...(canStatement
        ? [{ value: 'statement', label: 'Salary Statement for Everyone' }]
        : []),
    ],
    [canStatement]
  );

  const formatOptions = useMemo(
    () => [
      { value: 'pdf', label: 'PDF (.pdf)' },
      ...(canExport ? [{ value: 'excel', label: 'Excel (.xlsx)' }] : []),
    ],
    [canExport]
  );

  const {
    control,
    reset,
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(exportPayrollSchema),
    defaultValues: {
      exportType: 'summary',
      exportFormat: canExport ? 'excel' : 'pdf',
    },
  });

  useEffect(() => {
    if (show) {
      reset({
        exportType: 'summary',
        exportFormat: canExport ? 'excel' : 'pdf',
      });
    }
  }, [show, canExport, reset]);

  const exportType = watch('exportType');

  const onFormSubmit = handleSubmit(async (values) => {
    if (!payrollRun?.id) return;
    try {
      const result = await payrollRecordApi.exportPayroll({
        company: payrollRun.company,
        payrollRunId: payrollRun.id,
        exportType: values.exportType,
        exportFormat: values.exportFormat,
        runName: payrollRun.run_name,
      });
      if (result?.queued) {
        showToast(result.detail || 'Export queued.', 'info');
      } else {
        showToast('Export completed successfully.', 'success');
      }
      onHide();
    } catch (err) {
      showToast(err?.message || 'Export failed.', 'danger');
    }
  });

  const locationsLabel =
    payrollRun?.location_names ||
    payrollRun?.locations?.map((l) => l.name || l.location_name).filter(Boolean).join(', ') ||
    '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Export Payroll"
      size="md"
      onSubmit={onFormSubmit}
      submitLabel={isSubmitting ? 'Exporting...' : 'Export'}
      submitVariant="success"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFDropdown
            name="exportType"
            control={control}
            label="Export Type"
            required
            options={exportTypeOptions}
            isClearable={false}
          />
          <small className="text-muted d-block mt-1">
            {exportType === 'statement'
              ? 'Export individual payroll statements for all employees in a single PDF.'
              : 'Export payroll summary with salary details.'}
          </small>
        </Col>

        {exportType === 'summary' && (
          <Col md={12}>
            <RHFDropdown
              name="exportFormat"
              control={control}
              label="Export Format"
              required
              options={formatOptions}
              isClearable={false}
            />
          </Col>
        )}

        {payrollRun && (
          <Col md={12}>
            <div className="bg-body-tertiary p-3 rounded border">
              <h6 className="mb-2">Payroll Run Details</h6>
              <ul className="mb-0 small">
                <li>Run Name: {payrollRun.run_name}</li>
                <li>Company: {payrollRun.company_name}</li>
                <li>Pay Period: {payrollRun.pay_period_name}</li>
                <li>Locations: {locationsLabel}</li>
                <li>Employees: {payrollRun.total_employees || 0}</li>
                <li>Status: {payrollRun.status_display}</li>
                <li>Export Type: {exportType === 'summary' ? 'Summary' : 'Statement'}</li>
              </ul>
            </div>
          </Col>
        )}
      </Row>
    </CrudModal>
  );
}
