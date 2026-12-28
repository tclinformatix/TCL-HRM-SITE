'use client';

import React from 'react';
import { Col } from 'react-bootstrap';
import { RHFCurrencyInput, formatCurrency } from '@/core';

/**
 * Final salary input with the increment worked out from it.
 * `calculation` comes from `calculateIncrement`.
 */
export default function FinalSalaryFields({ calculation, disabled = false }) {
  const { baseSalary, finalSalary, incrementAmount, percent, isValid, error } = calculation;

  return (
    <>
      <Col md={12}>
        <RHFCurrencyInput
          name="final_amount"
          label="Final Salary"
          placeholder={baseSalary > 0 ? `Current: ${baseSalary.toFixed(2)}` : 'e.g. 55000.00'}
          disabled={disabled}
          required
        />
        {error && <div className="text-danger fs-12 mt-1">{error}</div>}
      </Col>

      {isValid && (
        <Col md={12}>
          <div className="p-3 bg-body-tertiary rounded border">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <span className="text-muted fs-12 d-block">Current Salary</span>
                <span className="fs-14 fw-medium text-body-emphasis font-monospace">
                  {formatCurrency(baseSalary)}
                </span>
              </div>
              <div className="text-center">
                <span className="text-muted fs-12 d-block">Increment</span>
                <span className="badge bg-success-subtle text-success fs-12 font-monospace">
                  +{formatCurrency(incrementAmount)} ({percent.toFixed(2)}%)
                </span>
              </div>
              <div className="text-end">
                <span className="text-muted fs-12 d-block">Final Salary</span>
                <span className="fs-15 fw-bold text-primary font-monospace">
                  {formatCurrency(finalSalary)}
                </span>
              </div>
            </div>
          </div>
        </Col>
      )}
    </>
  );
}
