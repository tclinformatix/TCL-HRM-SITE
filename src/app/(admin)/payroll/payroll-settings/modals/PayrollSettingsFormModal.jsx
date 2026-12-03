'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Col, OverlayTrigger, Row, Tab, Tabs, Tooltip } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  zodResolver,
} from '@/core';

import {
  PAYROLL_SETTINGS_DEFAULT_VALUES,
  payrollSettingsSchema,
  toPayrollSettingsPayload,
} from '../schemas/payrollSettingsSchema';

const EMPTY_ARRAY = [];
const EMPTY_OBJECT = {};

/**
 * Shared Create / Edit modal for Company Payroll Settings.
 */
export default function PayrollSettingsFormModal({
  mode = 'create',
  show,
  onHide,
  onSubmit,
  record = null,
  companies = EMPTY_ARRAY,
  preselectedCompany = '',
  choices = EMPTY_OBJECT,
  submitting = false,
}) {
  const isEdit = mode === 'edit';
  const [activeTab, setActiveTab] = useState('general');

  const form = useForm({
    resolver: zodResolver(payrollSettingsSchema),
    defaultValues: PAYROLL_SETTINGS_DEFAULT_VALUES,
  });

  const { control, watch, reset, getValues, setValue, getFieldState, handleSubmit } = form;

  const firstCompanyId = companies[0]?.id != null ? String(companies[0].id) : '';
  const firstCompanyIdRef = useRef(firstCompanyId);
  firstCompanyIdRef.current = firstCompanyId;

  const overtimeEnabled = watch('overtime_calculation_enabled');
  const taxEnabled = watch('tax_calculation_enabled');
  const autoCalculateTax = watch('auto_calculate_tax');
  const allowLatePenalty = watch('allow_late_penalty');

  useEffect(() => {
    if (!show) return;
    setActiveTab('general');
    if (isEdit && record) {
      reset({
        ...PAYROLL_SETTINGS_DEFAULT_VALUES,
        company: String(record.company || preselectedCompany || ''),
        payroll_frequency: record.payroll_frequency || 'MONTHLY',
        currency: record.currency || 'BDT',
        pay_period_start_day: record.pay_period_start_day ?? 1,
        pay_period_end_day: record.pay_period_end_day ?? 31,
        default_payment_date: record.default_payment_date ?? 5,
        overtime_calculation_enabled: Boolean(record.overtime_calculation_enabled),
        standard_working_hours_per_day: record.standard_working_hours_per_day ?? '8.00',
        overtime_multiplier: record.overtime_multiplier ?? '1.50',
        tax_calculation_enabled: Boolean(record.tax_calculation_enabled),
        auto_calculate_tax: Boolean(record.auto_calculate_tax),
        round_tax: Boolean(record.round_tax),
        auto_calculate_statutory_deductions: Boolean(record.auto_calculate_statutory_deductions),
        fiscal_start: record.fiscal_start || '2026-07-01',
        fiscal_end: record.fiscal_end || '2027-06-30',
        exemption_type: record.exemption_type || 'FIXED',
        exemption_amount: record.exemption_amount ?? 450000,
        company_tax_percentage: record.company_tax_percentage ?? '100.00',
        rebate_percentage: record.rebate_percentage ?? '3.00',
        allow_negative_pay: Boolean(record.allow_negative_pay),
        round_to_nearest_cent: Boolean(record.round_to_nearest_cent),
        allow_late_penalty: Boolean(record.allow_late_penalty),
        late_days_amount: record.late_days_amount ?? '500.00',
        late_days_threshold: record.late_days_threshold ?? 3,
        late_penalty_percentage: record.late_penalty_percentage ?? '80.00',
        use_fixed_30_days: record.use_fixed_30_days ?? true,
      });
    } else {
      reset({
        ...PAYROLL_SETTINGS_DEFAULT_VALUES,
        company: String(preselectedCompany || firstCompanyIdRef.current || ''),
      });
    }
  }, [show, isEdit, record, preselectedCompany, reset]);

  useEffect(() => {
    if (!show || isEdit || !firstCompanyId) return;
    if (!getValues('company') && !getFieldState('company').isDirty) {
      setValue('company', firstCompanyId, { shouldDirty: false });
    }
  }, [show, isEdit, firstCompanyId, getValues, getFieldState, setValue]);

  const frequencyOptions = Object.entries(choices.frequency_choices || {}).map(([value, label]) => ({
    value,
    label,
  }));
  const currencyOptions = Object.entries(choices.currency_choices || {}).map(([value, label]) => ({
    value,
    label,
  }));
  const exemptionOptions = Object.entries(choices.exemption_choices || {}).map(([value, label]) => ({
    value,
    label,
  }));

  const handleFormSubmit = handleSubmit((values) =>
    onSubmit?.(toPayrollSettingsPayload(values), form)
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Payroll Settings' : 'Create Payroll Settings'}
      size="lg"
      onSubmit={handleFormSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Settings'}
      submitting={submitting}
    >
      <div className="mb-3">
        <RHFCompanyField
          control={control}
          name="company"
          options={companies}
          disabled={isEdit || Boolean(preselectedCompany)}
          required
        />
      </div>

      <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'general')} className="mb-3">
        <Tab eventKey="general" title="General & Pay Period">
          <Row className="g-3 mt-1">
            <Col md={6}>
              <RHFSearchableDropdown
                control={control}
                name="payroll_frequency"
                label="Payroll Frequency"
                options={frequencyOptions}
                isClearable={false}
                required
              />
            </Col>
            <Col md={6}>
              <RHFSearchableDropdown
                control={control}
                name="currency"
                label="Currency"
                options={currencyOptions}
                isClearable={false}
                required
              />
            </Col>
            <Col md={4}>
              <RHFNumberInput
                control={control}
                name="pay_period_start_day"
                label="Pay Period Start Day"
                min={1}
                max={31}
                required
              />
            </Col>
            <Col md={4}>
              <RHFNumberInput
                control={control}
                name="pay_period_end_day"
                label="Pay Period End Day"
                min={1}
                max={31}
                required
              />
            </Col>
            <Col md={4}>
              <RHFNumberInput
                control={control}
                name="default_payment_date"
                label="Default Payment Date"
                min={1}
                max={31}
                required
              />
            </Col>
            <Col md={12}>
              <RHFSwitch
                control={control}
                name="use_fixed_30_days"
                id={`${mode}-use-fixed-30-days`}
                label="Use Fixed 30 Days (Standard month calculation)"
              />
            </Col>
          </Row>
        </Tab>

        <Tab eventKey="overtime" title="Overtime & Rules">
          <Row className="g-3 mt-1">
            <Col md={12}>
              <RHFSwitch
                control={control}
                name="overtime_calculation_enabled"
                id={`${mode}-ot-enabled`}
                label="Enable Overtime Calculation"
              />
            </Col>
            {overtimeEnabled && (
              <>
                <Col md={6}>
                  <RHFNumberInput
                    control={control}
                    name="standard_working_hours_per_day"
                    label="Standard Working Hours Per Day"
                    step="0.01"
                    min={0}
                    required
                  />
                </Col>
                <Col md={6}>
                  <RHFNumberInput
                    control={control}
                    name="overtime_multiplier"
                    label="Overtime Multiplier"
                    step="0.01"
                    min={0}
                    required
                  />
                </Col>
              </>
            )}
            <Col md={6} className="mt-3">
              <RHFSwitch
                control={control}
                name="allow_negative_pay"
                id={`${mode}-negative-pay`}
                label="Allow Negative Pay"
              />
            </Col>
            <Col md={6} className="mt-3">
              <RHFSwitch
                control={control}
                name="round_to_nearest_cent"
                id={`${mode}-round-cent`}
                label="Round to Nearest Cent"
              />
            </Col>
          </Row>
        </Tab>

        <Tab eventKey="tax" title="Tax & Deductions">
          <Row className="g-3 mt-1">
            <Col md={taxEnabled ? (autoCalculateTax ? 3 : 4) : 12}>
              <RHFSwitch
                control={control}
                name="tax_calculation_enabled"
                id={`${mode}-tax-enabled`}
                label="Enable Tax Calculation"
              />
            </Col>
            {taxEnabled && (
              <>
                <Col md={autoCalculateTax ? 3 : 4}>
                  <RHFSwitch
                    control={control}
                    name="auto_calculate_tax"
                    id={`${mode}-auto-tax`}
                    label="Auto Calculate Tax"
                  />
                </Col>
                {autoCalculateTax && (
                  <Col md={3}>
                    <RHFSwitch
                      control={control}
                      name="round_tax"
                      id={`${mode}-round-tax`}
                      label={
                        <span className="d-inline-flex align-items-center gap-1">
                          Round Tax
                          <OverlayTrigger
                            placement="top"
                            overlay={
                              <Tooltip id={`${mode}-round-tax-tooltip`}>
                                <div className="text-start">
                                  <strong>Tax Rounding Tiers:</strong>
                                  <ul className="mb-0 ps-3 mt-1" style={{ fontSize: '11px' }}>
                                    <li>Under 100: nearest 50</li>
                                    <li>100 to 999: nearest 100</li>
                                    <li>1,000+: nearest 500</li>
                                  </ul>
                                </div>
                              </Tooltip>
                            }
                          >
                            <span style={{ cursor: 'pointer' }}>
                              <IconifyIcon
                                icon="solar:info-circle-broken"
                                className="text-muted fs-14"
                              />
                            </span>
                          </OverlayTrigger>
                        </span>
                      }
                    />
                  </Col>
                )}
                <Col md={autoCalculateTax ? 3 : 4}>
                  <RHFSwitch
                    control={control}
                    name="auto_calculate_statutory_deductions"
                    id={`${mode}-auto-deductions`}
                    label="Auto Statutory Deductions"
                  />
                </Col>
              </>
            )}

            {taxEnabled && autoCalculateTax && (
              <>
                <Col md={6}>
                  <RHFDatePicker control={control} name="fiscal_start" label="Fiscal Year Start" required />
                </Col>
                <Col md={6}>
                  <RHFDatePicker control={control} name="fiscal_end" label="Fiscal Year End" required />
                </Col>
                <Col md={6}>
                  <RHFSearchableDropdown
                    control={control}
                    name="exemption_type"
                    label="Exemption Type"
                    options={exemptionOptions}
                    isClearable={false}
                  />
                </Col>
                <Col md={6}>
                  <RHFNumberInput
                    control={control}
                    name="exemption_amount"
                    label="Exemption Amount"
                    min={0}
                    required
                  />
                </Col>
                <Col md={6}>
                  <RHFNumberInput
                    control={control}
                    name="company_tax_percentage"
                    label="Company Tax Percentage (%)"
                    step="0.01"
                    min={0}
                    max={100}
                    required
                  />
                </Col>
                <Col md={6}>
                  <RHFNumberInput
                    control={control}
                    name="rebate_percentage"
                    label="Rebate Percentage (%)"
                    step="0.01"
                    min={0}
                    max={100}
                    required
                  />
                </Col>
              </>
            )}
          </Row>
        </Tab>

        <Tab eventKey="penalty" title="Late Penalty">
          <Row className="g-3 mt-1">
            <Col md={12}>
              <RHFSwitch
                control={control}
                name="allow_late_penalty"
                id={`${mode}-penalty-enabled`}
                label="Allow Late Penalty"
              />
            </Col>
            {allowLatePenalty && (
              <>
                <Col md={4}>
                  <RHFNumberInput
                    control={control}
                    name="late_days_amount"
                    label="No. of days' Salary to be deducted"
                    step="0.01"
                    min={0}
                    required
                  />
                </Col>
                <Col md={4}>
                  <RHFNumberInput
                    control={control}
                    name="late_days_threshold"
                    label="Late Days Threshold"
                    min={0}
                    required
                  />
                </Col>
                <Col md={4}>
                  <RHFNumberInput
                    control={control}
                    name="late_penalty_percentage"
                    label="Late Penalty Percentage (%)"
                    step="0.01"
                    min={0}
                    max={100}
                    required
                  />
                </Col>
              </>
            )}
          </Row>
        </Tab>
      </Tabs>
    </CrudModal>
  );
}
