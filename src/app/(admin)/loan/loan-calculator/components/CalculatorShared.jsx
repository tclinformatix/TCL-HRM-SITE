'use client';

import React from 'react';
import { AppButton, IconifyIcon, RHFDropdown, todayDhaka } from '@/core';

export const CALCULATION_METHODS = [
  { value: 'simple', label: 'Flat Rate (Simple Interest)' },
  { value: 'compound', label: 'Reducing Balance (EMI)' },
];

/** Both methods read `interest_rate` as an annual percentage; they differ in how it accrues. */
export const METHOD_HELP = {
  simple:
    'Interest is charged on the original amount for the full tenure and split evenly across installments.',
  compound: 'Each installment charges interest only on the balance still outstanding.',
};

export const todayIso = () => todayDhaka();

export function CalculatorEmptyState({ icon, title, message }) {
  return (
    <div className="text-center py-5">
      <IconifyIcon icon={icon} className="fs-1 text-muted mb-2 d-block mx-auto" />
      <h5 className="text-muted fs-15">{title}</h5>
      <p className="text-muted fs-13 mb-0">{message}</p>
    </div>
  );
}

export function CalculatorMethodField({ value }) {
  return (
    <div className="mb-3">
      <RHFDropdown
        name="calculation_method"
        label="Calculation Method"
        options={CALCULATION_METHODS}
        isClearable={false}
      />
      {METHOD_HELP[value] && (
        <div className="text-muted fs-12 mt-1">{METHOD_HELP[value]}</div>
      )}
    </div>
  );
}

export function CalculatorActionRow({
  onClear,
  label,
  icon,
  loading,
  canCalculate,
}) {
  return (
    <div className="d-flex flex-wrap gap-2 mt-3">
      <AppButton
        type="submit"
        variant="primary"
        loading={loading}
        disabled={loading || !canCalculate}
        icon={icon}
      >
        {label}
      </AppButton>
      <AppButton
        type="button"
        variant="outline-secondary"
        onClick={onClear}
        disabled={loading}
        icon="solar:restart-broken"
      >
        Clear
      </AppButton>
    </div>
  );
}
