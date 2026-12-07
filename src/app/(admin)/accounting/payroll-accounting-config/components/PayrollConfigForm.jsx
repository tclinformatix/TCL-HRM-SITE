'use client';

import { Card, CardBody, Col, Form, Row } from 'react-bootstrap';
import {
  AppButton,
  IconifyIcon,
  UniversalSearchableDropdown,
  guideAnchor,
} from '@/core';

/**
 * The GL accounts every payroll voucher is built from.
 *
 * Grouped the way the voucher reads rather than the way the model is declared: what payroll
 * costs (expense), what it owes (liability), what employees owe back (control), and where
 * the money comes from. Someone filling this in is thinking about a double entry, not a
 * field list.
 *
 * The three fields marked required are the ones without which nothing posts at all — the
 * same three `REQUIRED_CONFIG_FIELDS` reports. Everything else is only needed by the payroll
 * that actually uses it: a company that pays no bonuses never needs a bonus expense account,
 * and the posting says so by name if it turns out it does.
 */

const f = (key, label, options, extra = {}) => ({
    key,
    label,
    options,
    ...extra,
});

const FIELD_GROUPS = [
    {
        title: 'Journals',
        icon: 'solar:book-2-broken',
        hint: 'Which journal each voucher is written into.',
        fields: [
            f('payroll_journal', 'Payroll Journal', 'journals', {
                required: true,
                help: 'The salary accrual is posted here.',
            }),
            f('disbursement_journal', 'Default Disbursement Journal', 'journals', {
                help: 'Used for loan and advance payouts, and when a salary payment type has no voucher selected.',
            }),
            f('bank_payment_journal', 'Bank Payment Voucher', 'journals', {
                help: 'Salary, loans and advances paid by bank transfer. Falls back to the default disbursement journal.',
            }),
            f('cash_payment_journal', 'Cash Payment Voucher', 'journals', {
                help: 'Salary, loans and advances paid in cash. Falls back to the default disbursement journal.',
            }),
            f('cheque_payment_journal', 'Cheque Payment Voucher', 'journals', {
                help: 'Salary, loans and advances paid by cheque. Falls back to the default disbursement journal.',
            }),
        ],
    },
    {
        title: 'What payroll costs',
        icon: 'solar:wallet-money-broken',
        hint: 'Debited by the accrual — the expense side of the month.',
        fields: [
            f('basic_salary_expense', 'Basic Salary Expense', 'accounts', { required: true }),
            f('allowance_expense_default', 'Allowance Expense (default)', 'accounts', {
                help: 'Catch-all for allowance types with no specific account mapped.',
            }),
            f('overtime_expense', 'Overtime Expense', 'accounts'),
            f('bonus_expense', 'Bonus Expense', 'accounts'),
        ],
    },
    {
        title: 'What payroll owes',
        icon: 'solar:hand-money-broken',
        hint: 'Credited by the accrual, cleared by the disbursement.',
        fields: [
            f('salary_payable', 'Salary Payable', 'accounts', {
                required: true,
                help: 'Carries each employee as a subsidiary, so per-person balances tie back.',
            }),
            f('tax_payable', 'Tax Payable', 'accounts', {
                help: 'Carries each employee as a subsidiary, so withholding ties back per person.',
            }),
            f('other_deductions_payable_default', 'Other Deductions Payable (default)', 'accounts'),
            f('mess_fooding_payable', 'Mess Fooding Payable', 'accounts', {
                help: 'What payroll withheld for meals, credited per cost centre. Use a liability '
                    + 'if you collect from salary and settle with the caterer afterwards; use the '
                    + 'mess advance asset if you pay the caterer first and recover from salary, so '
                    + 'the credit clears that advance. Left empty it falls in with Other Deductions '
                    + 'Payable, where it went before it had an account of its own.',
            }),
        ],
    },
    {
        title: 'What employees owe back',
        icon: 'solar:card-recive-broken',
        hint: 'Debited when a loan or advance is paid out; credited as payroll recovers it.',
        fields: [
            f('employee_loan_receivable', 'Employee Loan Receivable', 'accounts'),
            f('employee_advance', 'Employee Advance', 'accounts', {
                help: 'Kept apart from loans so the two can be aged and reported separately.',
            }),
            f('loan_interest_income', 'Loan Interest Income', 'accounts', {
                help: 'Only used when a company has loan interest enabled.',
            }),
        ],
    },
    {
        title: 'Where the money comes from',
        icon: 'solar:banknote-2-broken',
        hint: 'Credited by disbursements. Cash and bank are separate assets.',
        fields: [
            f('default_payroll_bank_account', 'Default Payroll Bank Account', 'bank_accounts', {
                help: 'Used when a disbursement does not name one.',
            }),
            f('default_cash_account', 'Default Cash Account', 'accounts', {
                help: 'For employees whose payment method is cash.',
            }),
        ],
    },
];

export const PAYROLL_CONFIG_FIELDS = FIELD_GROUPS.flatMap((group) =>
    group.fields.map((field) => field.key)
);

export const buildInitialPayrollFormData = (data = null) => {
    const next = {};
    PAYROLL_CONFIG_FIELDS.forEach((field) => {
        next[field] = data && data[field] !== undefined && data[field] !== null ? data[field] : '';
    });
    return next;
};

const PayrollConfigForm = ({
    formData,
    config,
    isEditing,
    submitting,
    canUpdate,
    canAudit,
    optionSets = {},
    missing = [],
    onFormChange,
    onEdit,
    onCancel,
    onSubmit,
    onShowHistory,
}) => {
    const readOnly = !isEditing;

    return (
        <Form onSubmit={onSubmit}>
            <div className="d-flex justify-content-end gap-2 mb-3">
                {canAudit && (
                    <AppButton variant="soft-secondary" size="sm" icon="solar:history-broken"
                        onClick={onShowHistory} type="button">
                        History
                    </AppButton>
                )}
                {readOnly && canUpdate && (
                    <AppButton variant="primary" size="sm" icon="solar:pen-broken"
                        onClick={onEdit} type="button">
                        {config ? 'Edit Configuration' : 'Set Up Configuration'}
                    </AppButton>
                )}
                {!readOnly && (
                    <>
                        <AppButton variant="light" size="sm" onClick={onCancel} type="button"
                            disabled={submitting}>
                            Cancel
                        </AppButton>
                        <AppButton variant="success" size="sm" type="submit" disabled={submitting}
                            icon="solar:check-circle-broken">
                            {submitting ? 'Saving…' : 'Save Configuration'}
                        </AppButton>
                    </>
                )}
            </div>

            <Row className="g-3">
                {FIELD_GROUPS.map((group) => (
                    <Col md={6} key={group.title}>
                        <Card className="border shadow-none h-100">
                            <CardBody>
                                <div className="d-flex align-items-center gap-2 mb-1">
                                    <IconifyIcon icon={group.icon} className="fs-18 text-primary" />
                                    <h5 className="mb-0 fw-bold fs-14">{group.title}</h5>
                                </div>
                                <p className="text-muted fs-12 mb-3">{group.hint}</p>

                                {group.fields.map((field) => {
                                    const isMissing = missing.includes(field.key)
                                    return (
                                        <Form.Group className="mb-3" key={field.key}>
                                            <Form.Label className="fs-13 mb-1">
                                                {field.label}
                                                {field.required && <span className="text-danger ms-1">*</span>}
                                                {isMissing && (
                                                    <span className="badge bg-danger-subtle text-danger ms-2 fw-normal">
                                                        required, not set
                                                    </span>
                                                )}
                                            </Form.Label>
                                            <UniversalSearchableDropdown
                                                options={optionSets[field.options] || []}
                                                value={formData[field.key] || ''}
                                                onChange={(e) => onFormChange(field.key, e.target.value)}
                                                placeholder="Not set"
                                                showIcon={false}
                                                disabled={readOnly || submitting}
                                                valueKey="value"
                                                labelKey="label"
                                            />
                                            {field.help && (
                                                <Form.Text muted className="fs-12">{field.help}</Form.Text>
                                            )}
                                        </Form.Group>
                                    )
                                })}
                            </CardBody>
                        </Card>
                    </Col>
                ))}
            </Row>
        </Form>
    );
};

export default PayrollConfigForm;
