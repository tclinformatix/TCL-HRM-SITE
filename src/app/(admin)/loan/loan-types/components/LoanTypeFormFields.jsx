'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { useFormContext, useWatch } from 'react-hook-form';
import {
  RHFTextInput,
  RHFDropdown,
  RHFCurrencyInput,
  RHFPercentInput,
  RHFNumberInput,
  RHFTextarea,
  RHFSwitch,
} from '@/core';
import {
  REPAYMENT_TYPE_OPTIONS,
  CALCULATION_TYPE_OPTIONS,
  INTEREST_METHOD_OPTIONS,
} from '../utils/loanTypeConstants';

export const EMPTY_LOAN_TYPE_DEFAULTS = {
  company: '',
  loan_name: '',
  max_loan_calculation_type: 'FIXED',
  max_loan_amount: '',
  max_loan_percentage: '',
  interest_rate: 0,
  interest_method: 'FLAT',
  max_repayment_period_months: 12,
  repayment_type: 'MONTHLY',
  allow_multiple: false,
  is_active: true,
  description: '',
};

/**
 * Shared RHF field layout for Create and Edit Loan Type modals.
 * Consumes FormProvider context from <CrudModal /> with zero manual Controller boilerplate.
 */
export default function LoanTypeFormFields({ idPrefix = 'loan-type' }) {
  const { control } = useFormContext();
  const calculationType = useWatch({ control, name: 'max_loan_calculation_type' });
  const isActive = useWatch({ control, name: 'is_active' });
  const isPercentage = calculationType === 'PERCENTAGE';

  return (
    <Row className="g-3">
      {/* Loan Name */}
      <Col md={12}>
        <RHFTextInput
          name="loan_name"
          label="Loan Name"
          placeholder="e.g. Personal Loan, Emergency Loan"
          helperText="The loan code is generated automatically."
          required
        />
      </Col>

      {/* Max Limit */}
      <Col md={6}>
        <RHFDropdown
          name="max_loan_calculation_type"
          type="max_loan_calculation_type"
          label="Maximum Limit Type"
          options={CALCULATION_TYPE_OPTIONS}
          isClearable={false}
          required
        />
      </Col>

      <Col md={6}>
        {isPercentage ? (
          <RHFPercentInput
            name="max_loan_percentage"
            label="Maximum Loan (% of Salary)"
            placeholder="e.g. 200"
            min={0}
            max={1000}
            helperText="e.g. 200 allows up to twice the employee's salary."
            required
          />
        ) : (
          <RHFCurrencyInput
            name="max_loan_amount"
            label="Maximum Loan Amount"
            placeholder="0.00"
            min={0}
            required
          />
        )}
      </Col>

      {/* Interest */}
      <Col md={6}>
        <RHFPercentInput
          name="interest_rate"
          label="Interest Rate (% per year)"
          min={0}
          max={100}
          required
        />
      </Col>

      <Col md={6}>
        <RHFDropdown
          name="interest_method"
          type="interest_method"
          label="Interest Method"
          options={INTEREST_METHOD_OPTIONS}
          isClearable={false}
          required
        />
        <div className="text-muted fs-11 mt-1">
          Only used once interest is enabled for the company in Loan Settings. Flat charges interest
          on the original principal for the whole term; reducing balance charges it on what is still
          owed.
        </div>
      </Col>

      {/* Repayment */}
      <Col md={6}>
        <RHFNumberInput
          name="max_repayment_period_months"
          label="Max Repayment Period (months)"
          min={1}
          step={1}
          required
        />
      </Col>

      <Col md={6}>
        <RHFDropdown
          name="repayment_type"
          type="repayment_type"
          label="Repayment Type"
          options={REPAYMENT_TYPE_OPTIONS}
          isClearable={false}
          required
        />
      </Col>

      {/* Description */}
      <Col md={12}>
        <RHFTextarea
          name="description"
          label="Description"
          rows={3}
          placeholder="Optional description or eligibility notes..."
        />
      </Col>

      {/* Policy Switches */}
      <Col md={6}>
        <div className="border rounded p-2 bg-light bg-opacity-50 h-100">
          <RHFSwitch
            name="allow_multiple"
            id={`${idPrefix}-multiple-switch`}
            label="Allow Multiple Loans"
            description="An employee may hold more than one loan of this type at once."
            className="mb-0"
          />
        </div>
      </Col>

      <Col md={6}>
        <div className="border rounded p-2 bg-light bg-opacity-50 h-100">
          <RHFSwitch
            name="is_active"
            id={`${idPrefix}-active-switch`}
            label={isActive ? 'Active' : 'Inactive'}
            description="Available for new loan applications."
            className="mb-0"
          />
        </div>
      </Col>
    </Row>
  );
}
