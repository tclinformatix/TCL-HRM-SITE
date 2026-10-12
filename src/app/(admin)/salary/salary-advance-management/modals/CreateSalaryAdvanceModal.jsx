'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Card } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';

import CrudModal from '@/components/crud/CrudModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import {
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
} from '@/components/form/rhf';
import EarlyPayoutEligibleNotice from '@/components/payroll/EarlyPayoutEligibleNotice';
import ImportEmergencyRecordPicker from '../components/ImportEmergencyRecordPicker';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { salaryAdvanceSchema } from '../schemas/salaryAdvanceSchema';
import { formatCurrency } from '@/utils/numberFormatter';
import { applyServerErrors } from '@/utils/applyServerErrors';

export default function CreateSalaryAdvanceModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId = '',
  preselectedCompany = '',
  submitting = false,
  formErrors = {},
  onSuccess,
}) {
  const [selectedCompany, setSelectedCompany] = useState(
    companyId || preselectedCompany || ''
  );
  const activeCompany = selectedCompany || companyId || preselectedCompany;

  // Importing a Not Migrated record from Emergency Advance & Early Payouts
  const [importMode, setImportMode] = useState(false);
  const [sourceRecord, setSourceRecord] = useState(null);
  const [selectedPeriodInfo, setSelectedPeriodInfo] = useState(null);

  const defaultValues = useMemo(
    () => ({
      employee: '',
      advance_amount: '',
      advance_date: new Date().toISOString().split('T')[0],
      recovery_start_period: '',
      recovery_installments: 1,
      reason: '',
      remarks: '',
      source_emergency_record: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(salaryAdvanceSchema),
    defaultValues,
  });

  const {
    setValue,
    reset,
    setError,
    control,
    formState: { errors },
  } = form;

  const watchedEmployee = useWatch({ control, name: 'employee' });
  const watchedAmount = useWatch({ control, name: 'advance_amount' });
  const watchedInstallments = useWatch({ control, name: 'recovery_installments' });
  const watchedPeriod = useWatch({ control, name: 'recovery_start_period' });
  const watchedReason = useWatch({ control, name: 'reason' });
  const watchedRemarks = useWatch({ control, name: 'remarks' });

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      setSelectedCompany(companyId || preselectedCompany || '');
      setImportMode(false);
      setSourceRecord(null);
      setSelectedPeriodInfo(null);
      reset(defaultValues);
    }
  }, [show, companyId, preselectedCompany, reset, defaultValues]);

  // Apply server errors from parent
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  // Handle emergency record import selection
  const handleImportSelect = (record) => {
    setSourceRecord(record);
    if (!record) return;
    setValue('employee', String(record.employee_id), { shouldValidate: true });
    setValue('advance_amount', String(record.amount), { shouldValidate: true });
    setValue('recovery_start_period', String(record.pay_period), { shouldValidate: true });
    setValue('recovery_installments', 1, { shouldValidate: true });
    setValue('source_emergency_record', String(record.id || ''));
    if (record.reason) setValue('reason', record.reason, { shouldValidate: true });
    if (record.remarks) setValue('remarks', record.remarks);
  };

  const handleImportToggle = (e) => {
    const on = e.target.checked;
    setImportMode(on);
    if (!on) {
      setSourceRecord(null);
      setValue('source_emergency_record', '');
    }
  };

  // Calculated installment projection
  const installmentAmount = useMemo(() => {
    const amt = parseFloat(watchedAmount) || 0;
    const inst = parseInt(watchedInstallments, 10) || 1;
    if (amt > 0 && inst > 0) {
      return (amt / inst).toFixed(2);
    }
    return '0.00';
  }, [watchedAmount, watchedInstallments]);

  // Check if chosen period's payroll is already approved
  const approvedPayrollRunId = watchedEmployee && selectedPeriodInfo?.raw?.approved_payroll_run_id;

  const buildEarlyPayoutHref = () => {
    const params = new URLSearchParams();
    if (activeCompany) params.set('company', activeCompany);
    if (approvedPayrollRunId) params.set('early_payout_run', approvedPayrollRunId);
    if (watchedEmployee) params.set('early_payout_employee', watchedEmployee);
    if (watchedReason?.trim()) params.set('early_payout_reason', watchedReason.trim());
    if (watchedRemarks?.trim()) params.set('early_payout_remarks', watchedRemarks.trim());
    return `/salary/employee-early-payouts?${params.toString()}`;
  };

  const handleSubmit = (values) => {
    if (approvedPayrollRunId) return;
    const payload = {
      employee: values.employee,
      advance_amount: String(values.advance_amount),
      advance_date: values.advance_date,
      recovery_start_period: values.recovery_start_period,
      recovery_installments: parseInt(values.recovery_installments, 10),
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
      ...(values.source_emergency_record ? { source_emergency_record: values.source_emergency_record } : {}),
      ...(activeCompany ? { company: activeCompany } : {}),
    };

    if (typeof onSubmit === 'function') {
      onSubmit(payload);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Advance"
      titleIcon="solar:money-bag-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Advance"
      submitDisabled={Boolean(approvedPayrollRunId)}
    >
      <Row className="g-3">
        {/* Company Filter (if applicable) */}
        {companies.length > 1 && (
          <Col md={12}>
            <CompanyFilter
              companyOptions={companies}
              company={activeCompany}
              onCompanyChange={(c) => {
                setSelectedCompany(c);
                setValue('employee', '');
                setValue('recovery_start_period', '');
              }}
            />
          </Col>
        )}

        {/* Import from Emergency Advance Toggle */}
        <Col md={12}>
          <div className="d-flex align-items-center justify-content-between p-2 rounded border bg-light-subtle">
            <div>
              <Form.Check
                type="switch"
                id="import-emergency-switch"
                label={
                  <span className="fw-medium fs-13">
                    Import from Emergency Advance & Early Payouts
                  </span>
                }
                checked={importMode}
                onChange={handleImportToggle}
              />
              <div className="text-muted fs-11 ms-4 ps-1">
                Import an existing un-migrated emergency record to populate advance details.
              </div>
            </div>
          </div>
        </Col>

        {/* Emergency Record Picker */}
        {importMode && activeCompany && (
          <Col md={12}>
            <ImportEmergencyRecordPicker
              companyId={activeCompany}
              selectedId={sourceRecord?.id}
              onSelect={handleImportSelect}
            />
          </Col>
        )}

        {/* Employee */}
        <Col md={6}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={salaryAdvanceApi.getUtils}
            companyId={activeCompany}
            label="Employee"
            placeholder="Select Employee..."
            required
            resetFieldsOnChange={['recovery_start_period']}
          />
        </Col>

        {/* Advance Date */}
        <Col md={6}>
          <RHFDatePicker
            name="advance_date"
            label="Advance Date"
            placeholder="YYYY-MM-DD"
            maxDate={new Date().toISOString().split('T')[0]}
            required
          />
        </Col>

        {/* Advance Amount */}
        <Col md={6}>
          <RHFCurrencyInput
            name="advance_amount"
            label="Advance Amount"
            placeholder="e.g. 15,000"
            required
          />
        </Col>

        {/* Recovery Installments */}
        <Col md={6}>
          <RHFNumberInput
            name="recovery_installments"
            label="Recovery Installments"
            placeholder="Number of installments (e.g. 1)"
            min={1}
            max={120}
            required
          />
        </Col>

        {/* Recovery Start Period */}
        <Col md={12}>
          <RHFDropdown
            name="recovery_start_period"
            type="pay_period"
            utilsApi={salaryAdvanceApi.getUtils}
            companyId={activeCompany}
            dependencies={watchedEmployee ? { employee: watchedEmployee } : {}}
            label="Recovery Start Pay Period"
            placeholder="Select Pay Period..."
            required
            onValueChange={(val, option) => {
              setSelectedPeriodInfo(option);
            }}
          />
        </Col>

        {/* Early Payout Notice if Period Payroll is already approved */}
        {approvedPayrollRunId && (
          <Col md={12}>
            <EarlyPayoutEligibleNotice href={buildEarlyPayoutHref()} />
          </Col>
        )}

        {/* Installment Projection Tile */}
        {parseFloat(watchedAmount) > 0 && (
          <Col md={12}>
            <Card className="bg-light-subtle border">
              <Card.Body className="py-2 px-3 d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-muted fs-12 fw-medium">Projected Monthly Deduction</span>
                  <div className="fs-11 text-muted">
                    Total: {formatCurrency(watchedAmount)} across {watchedInstallments || 1} installment(s)
                  </div>
                </div>
                <div className="fs-16 fw-bold font-monospace text-primary">
                  {formatCurrency(installmentAmount)} / mo
                </div>
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Reason for Advance */}
        <Col md={12}>
          <RHFTextarea
            name="reason"
            label="Reason for Advance"
            placeholder="Specify reason for advance..."
            rows={2}
            required
          />
        </Col>

        {/* Remarks */}
        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            placeholder="Additional comments or notes..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
