'use client';

import React from 'react';
import { Card, CardBody, Spinner, Badge } from 'react-bootstrap';
import { AppButton, IconifyIcon, formatCurrency } from '@/core';

const formatNumber = (value) =>
    Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });

const Row = ({ label, children, strong = false }) => (
    <div className="d-flex justify-content-between align-items-center py-1 fs-12">
        <span className="text-muted">{label}</span>
        <span className={`font-monospace ${strong ? 'fw-bold text-body-emphasis' : 'text-body-emphasis'}`}>{children}</span>
    </div>
);

/**
 * Shows how a bonus type works out for an employee: their salary, the bonus
 * type's rule, and the resulting amount. Driven by the calculate-amount response.
 */
export default function BonusBreakdownCard({ data, loading = false, enteredAmount, onUseAmount }) {
    if (loading) {
        return (
            <Card className="border bg-body-tertiary shadow-none mb-0">
                <CardBody className="p-3 text-muted fs-12 d-flex align-items-center gap-2">
                    <Spinner animation="border" size="sm" style={{ width: 12, height: 12 }} />
                    Calculating bonus breakdown...
                </CardBody>
            </Card>
        );
    }
    if (!data) return null;

    const salary = data.breakdown?.salary;
    const bonusType = data.breakdown?.bonus_type || {};
    const calculationType = bonusType.calculation_type || data.calculation_type;
    const calculated = data.calculated_amount;
    const hasCalculated = calculated !== null && calculated !== undefined;
    const differs =
        hasCalculated && enteredAmount !== '' && enteredAmount !== undefined && enteredAmount !== null
        && Number(enteredAmount) !== Number(calculated);

    let formula = null;
    if (hasCalculated && calculationType === 'PERCENTAGE' && salary?.monthly_salary) {
        formula = `${formatCurrency(salary.monthly_salary)} × ${formatNumber(bonusType.percentage)}%`;
    } else if (hasCalculated && bonusType.default_amount) {
        formula = calculationType === 'PERFORMANCE' ? 'Base amount of bonus type' : 'Fixed amount of bonus type';
    }

    return (
        <Card className="border bg-body-tertiary shadow-none mb-0">
            <CardBody className="p-3">
                <div className="d-flex align-items-center justify-content-between mb-2">
                    <h6 className="mb-0 fs-13 fw-bold text-body-emphasis d-flex align-items-center gap-1">
                        <IconifyIcon icon="solar:calculator-minimalistic-bold-duotone" className="fs-16 text-primary" />
                        Bonus Breakdown
                    </h6>
                    <div className="d-flex gap-1">
                        <Badge bg="primary-subtle" text="primary-emphasis">{bonusType.calculation_type_display || calculationType}</Badge>
                        {bonusType.is_taxable !== undefined && (
                            <Badge bg={bonusType.is_taxable ? 'warning-subtle' : 'success-subtle'} text={bonusType.is_taxable ? 'warning-emphasis' : 'success-emphasis'}>
                                {bonusType.is_taxable ? 'Taxable' : 'Non-taxable'}
                            </Badge>
                        )}
                    </div>
                </div>

                <div className="row g-3">
                    <div className="col-md-6">
                        <div className="text-uppercase text-muted fw-semibold fs-11 mb-1">Salary</div>
                        {salary ? (
                            <>
                                <Row label="Structure">
                                    {salary.salary_structure_name}
                                    {salary.is_custom && <Badge bg="info-subtle" text="info-emphasis" className="ms-1">Custom</Badge>}
                                </Row>
                                {salary.salary_basis === 'HOURLY_RATE' ? (
                                    <>
                                        <Row label="Hourly rate">{formatCurrency(salary.rate)}</Row>
                                        <Row label="Hours / month">{formatNumber(salary.working_hours_per_month)}</Row>
                                    </>
                                ) : (
                                    <Row label="Base salary">{formatCurrency(salary.rate)}</Row>
                                )}
                                <Row label="Monthly salary" strong>{formatCurrency(salary.monthly_salary)}</Row>
                            </>
                        ) : (
                            <div className="text-muted fs-12">No active salary structure assigned.</div>
                        )}
                    </div>

                    <div className="col-md-6">
                        <div className="text-uppercase text-muted fw-semibold fs-11 mb-1">
                            {bonusType.bonus_name || data.bonus_type_name}
                        </div>
                        {calculationType === 'PERCENTAGE' && (
                            <Row label="Percentage of salary">{formatNumber(bonusType.percentage)}%</Row>
                        )}
                        {calculationType !== 'PERCENTAGE' && (
                            <Row label={calculationType === 'PERFORMANCE' ? 'Base amount' : 'Fixed amount'}>
                                {bonusType.default_amount ? formatCurrency(bonusType.default_amount) : '—'}
                            </Row>
                        )}
                        {formula && <Row label="Calculation">{formula}</Row>}
                        <Row label="Calculated bonus" strong>
                            {hasCalculated ? formatCurrency(calculated) : '—'}
                        </Row>
                    </div>
                </div>

                {!hasCalculated && data.message && (
                    <div className="text-warning fs-12 mt-2">{data.message}</div>
                )}
                {differs && (
                    <div className="d-flex align-items-center justify-content-between mt-2 pt-2 border-top fs-12">
                        <span className="text-muted">
                            Entered amount {formatCurrency(enteredAmount)} differs from the calculated amount.
                        </span>
                        {onUseAmount && (
                            <AppButton size="sm" variant="link" className="p-0 fs-12" style={{ height: 'auto' }} onClick={() => onUseAmount(String(calculated))}>
                                Use calculated
                            </AppButton>
                        )}
                    </div>
                )}
            </CardBody>
        </Card>
    );
}
