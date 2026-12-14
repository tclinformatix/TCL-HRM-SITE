import React from 'react';
import { Badge } from 'react-bootstrap';
import { formatCurrency } from '@/core';
import {
  PAYROLL_SETTINGS_DEFAULT_VALUES,
  payrollSettingsSchema,
  toPayrollSettingsPayload,
} from '../schemas/payrollSettingsSchema';

const toChoiceOptions = (map = {}) =>
  Object.entries(map || {}).map(([value, label]) => ({ value, label }));

const renderEnabledBadge = (val) => (
  <Badge
    bg={val ? 'success-subtle' : 'secondary-subtle'}
    className={val ? 'text-success fs-12 px-2 py-1' : 'text-secondary fs-12 px-2 py-1'}
  >
    {val ? 'Enabled' : 'Disabled'}
  </Badge>
);

/**
 * Declarative Architecture F form & read-view configuration for General Payroll Settings.
 */
export function buildPayrollSettingsFormConfig({ lookups = {}, companyId = '' } = {}) {
  const frequencyOptions = toChoiceOptions(lookups?.frequency_choices);
  const currencyOptions = toChoiceOptions(lookups?.currency_choices);
  const exemptionOptions = toChoiceOptions(lookups?.exemption_choices);

  return {
    schema: payrollSettingsSchema,
    defaultValues: {
      ...PAYROLL_SETTINGS_DEFAULT_VALUES,
      company: String(companyId || ''),
    },
    initialValues: (record) => {
      if (!record) {
        return {
          ...PAYROLL_SETTINGS_DEFAULT_VALUES,
          company: String(companyId || ''),
        };
      }
      return {
        ...PAYROLL_SETTINGS_DEFAULT_VALUES,
        company: String(record.company || companyId || ''),
        payroll_frequency: record.payroll_frequency || 'MONTHLY',
        currency: record.currency || 'BDT',
        pay_period_start_day: record.pay_period_start_day ?? 1,
        pay_period_end_day: record.pay_period_end_day ?? 31,
        default_payment_date: record.default_payment_date ?? 5,
        use_fixed_30_days: record.use_fixed_30_days ?? true,
        overtime_calculation_enabled: Boolean(record.overtime_calculation_enabled),
        standard_working_hours_per_day: record.standard_working_hours_per_day ?? '8.00',
        overtime_multiplier: record.overtime_multiplier ?? '1.50',
        allow_negative_pay: Boolean(record.allow_negative_pay),
        round_to_nearest_cent: Boolean(record.round_to_nearest_cent),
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
        allow_late_penalty: Boolean(record.allow_late_penalty),
        late_days_amount: record.late_days_amount ?? '500.00',
        late_days_threshold: record.late_days_threshold ?? 3,
        late_penalty_percentage: record.late_penalty_percentage ?? '80.00',
      };
    },
    transformSubmit: (values) =>
      toPayrollSettingsPayload({
        ...values,
        company: companyId || values.company,
      }),
    sections: [
      {
        key: 'general',
        title: 'General & Pay Period',
        icon: 'solar:calendar-broken',
        fields: [
          {
            name: 'payroll_frequency',
            label: 'Payroll Frequency',
            type: 'select',
            col: 4,
            required: true,
            isClearable: false,
            options: frequencyOptions,
            readRender: (rec) =>
              lookups?.frequency_choices?.[rec?.payroll_frequency] ||
              rec?.payroll_frequency ||
              '—',
          },
          {
            name: 'currency',
            label: 'Currency',
            type: 'select',
            col: 4,
            required: true,
            isClearable: false,
            options: currencyOptions,
            readRender: (rec) =>
              lookups?.currency_choices?.[rec?.currency] || rec?.currency || '—',
          },
          {
            name: 'use_fixed_30_days',
            label: 'Use Fixed 30 Days (Standard month calculation)',
            type: 'switch',
            col: 4,
            trueLabel: 'Fixed 30 Days',
            falseLabel: 'Actual Days',
          },
          {
            name: 'pay_period_start_day',
            label: 'Pay Period Start Day',
            type: 'number',
            col: 4,
            min: 1,
            max: 31,
            required: true,
            readRender: (rec) => (rec?.pay_period_start_day ? `Day ${rec.pay_period_start_day}` : '—'),
          },
          {
            name: 'pay_period_end_day',
            label: 'Pay Period End Day',
            type: 'number',
            col: 4,
            min: 1,
            max: 31,
            required: true,
            readRender: (rec) => (rec?.pay_period_end_day ? `Day ${rec.pay_period_end_day}` : '—'),
          },
          {
            name: 'default_payment_date',
            label: 'Default Payment Date',
            type: 'number',
            col: 4,
            min: 1,
            max: 31,
            required: true,
            readRender: (rec) => (rec?.default_payment_date ? `Day ${rec.default_payment_date}` : '—'),
          },
        ],
      },
      {
        key: 'overtime',
        title: 'Overtime & Calculation Rules',
        icon: 'solar:clock-circle-broken',
        fields: [
          {
            name: 'overtime_calculation_enabled',
            label: 'Enable Overtime Calculation',
            type: 'switch',
            col: 4,
            readRender: (rec) => renderEnabledBadge(rec?.overtime_calculation_enabled),
          },
          {
            name: 'allow_negative_pay',
            label: 'Allow Negative Pay',
            type: 'switch',
            col: 4,
            readRender: (rec) => renderEnabledBadge(rec?.allow_negative_pay),
          },
          {
            name: 'round_to_nearest_cent',
            label: 'Round to Nearest Cent',
            type: 'switch',
            col: 4,
            readRender: (rec) => renderEnabledBadge(rec?.round_to_nearest_cent),
          },
          {
            name: 'standard_working_hours_per_day',
            label: 'Standard Working Hours Per Day',
            type: 'number',
            col: 6,
            step: '0.01',
            min: 0,
            required: true,
            when: (v) => Boolean(v?.overtime_calculation_enabled),
            readRender: (rec) => `${rec?.standard_working_hours_per_day ?? '8.00'} hrs`,
          },
          {
            name: 'overtime_multiplier',
            label: 'Overtime Multiplier',
            type: 'number',
            col: 6,
            step: '0.01',
            min: 0,
            required: true,
            when: (v) => Boolean(v?.overtime_calculation_enabled),
            readRender: (rec) => `${rec?.overtime_multiplier ?? '1.50'}x rate`,
          },
        ],
      },
      {
        key: 'tax',
        title: 'Tax & Statutory Deductions',
        icon: 'solar:bill-list-broken',
        fields: [
          {
            name: 'tax_calculation_enabled',
            label: 'Enable Tax Calculation',
            type: 'switch',
            col: 3,
            readRender: (rec) => renderEnabledBadge(rec?.tax_calculation_enabled),
          },
          {
            name: 'auto_calculate_tax',
            label: 'Auto Calculate Tax',
            type: 'switch',
            col: 3,
            when: (v) => Boolean(v?.tax_calculation_enabled),
            readRender: (rec) => renderEnabledBadge(rec?.auto_calculate_tax),
          },
          {
            name: 'round_tax',
            label: 'Round Tax',
            type: 'switch',
            col: 3,
            helperText: 'Under 100: nearest 50 • 100–999: nearest 100 • 1,000+: nearest 500',
            when: (v) => Boolean(v?.tax_calculation_enabled && v?.auto_calculate_tax),
            readRender: (rec) => renderEnabledBadge(rec?.round_tax),
          },
          {
            name: 'auto_calculate_statutory_deductions',
            label: 'Auto Statutory Deductions',
            type: 'switch',
            col: 3,
            when: (v) => Boolean(v?.tax_calculation_enabled),
            readRender: (rec) => renderEnabledBadge(rec?.auto_calculate_statutory_deductions),
          },
          {
            name: 'fiscal_start',
            label: 'Fiscal Year Start',
            type: 'date',
            col: 4,
            required: true,
            when: (v) => Boolean(v?.tax_calculation_enabled && v?.auto_calculate_tax),
          },
          {
            name: 'fiscal_end',
            label: 'Fiscal Year End',
            type: 'date',
            col: 4,
            required: true,
            when: (v) => Boolean(v?.tax_calculation_enabled && v?.auto_calculate_tax),
          },
          {
            name: 'exemption_type',
            label: 'Exemption Type',
            type: 'select',
            col: 4,
            isClearable: false,
            options: exemptionOptions,
            when: (v) => Boolean(v?.tax_calculation_enabled && v?.auto_calculate_tax),
            readRender: (rec) =>
              lookups?.exemption_choices?.[rec?.exemption_type] || rec?.exemption_type || '—',
          },
          {
            name: 'exemption_amount',
            label: 'Exemption Amount',
            type: 'number',
            col: 4,
            min: 0,
            required: true,
            when: (v) => Boolean(v?.tax_calculation_enabled && v?.auto_calculate_tax),
            readRender: (rec) =>
              `${formatCurrency(rec?.exemption_amount ?? 0)} ${rec?.currency || ''}`.trim(),
          },
          {
            name: 'company_tax_percentage',
            label: 'Company Tax Percentage (%)',
            type: 'number',
            col: 4,
            step: '0.01',
            min: 0,
            max: 100,
            required: true,
            when: (v) => Boolean(v?.tax_calculation_enabled && v?.auto_calculate_tax),
            readRender: (rec) => `${rec?.company_tax_percentage ?? 0}%`,
          },
          {
            name: 'rebate_percentage',
            label: 'Rebate Percentage (%)',
            type: 'number',
            col: 4,
            step: '0.01',
            min: 0,
            max: 100,
            required: true,
            when: (v) => Boolean(v?.tax_calculation_enabled && v?.auto_calculate_tax),
            readRender: (rec) => `${rec?.rebate_percentage ?? 0}%`,
          },
        ],
      },
      {
        key: 'penalty',
        title: 'Late Penalty',
        icon: 'solar:danger-triangle-broken',
        fields: [
          {
            name: 'allow_late_penalty',
            label: 'Allow Late Penalty',
            type: 'switch',
            col: 12,
            readRender: (rec) => renderEnabledBadge(rec?.allow_late_penalty),
          },
          {
            name: 'late_days_amount',
            label: "No. of days' Salary to be deducted",
            type: 'number',
            col: 4,
            step: '0.01',
            min: 0,
            required: true,
            when: (v) => Boolean(v?.allow_late_penalty),
            readRender: (rec) =>
              `${formatCurrency(rec?.late_days_amount ?? 0)} ${rec?.currency || ''}`.trim(),
          },
          {
            name: 'late_days_threshold',
            label: 'Late Days Threshold',
            type: 'number',
            col: 4,
            min: 0,
            required: true,
            when: (v) => Boolean(v?.allow_late_penalty),
            readRender: (rec) => `${rec?.late_days_threshold ?? 0} days`,
          },
          {
            name: 'late_penalty_percentage',
            label: 'Late Penalty Percentage (%)',
            type: 'number',
            col: 4,
            step: '0.01',
            min: 0,
            max: 100,
            required: true,
            when: (v) => Boolean(v?.allow_late_penalty),
            readRender: (rec) => `${rec?.late_penalty_percentage ?? 0}%`,
          },
        ],
      },
    ],
  };
}

export default buildPayrollSettingsFormConfig;
