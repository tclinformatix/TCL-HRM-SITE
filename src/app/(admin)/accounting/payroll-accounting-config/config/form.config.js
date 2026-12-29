import { z } from 'zod';
import { SENTINEL_UNCONFIGURED_ID } from '@/core';

const requiredPayrollId = (label) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, `${label} is required.`)
    .refine(
      (v) => v !== SENTINEL_UNCONFIGURED_ID,
      `${label} requires an initialized Chart of Accounts.`
    );

const optionalPayrollId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v == null ? '' : String(v).trim()))
  .refine(
    (v) => v !== SENTINEL_UNCONFIGURED_ID,
    'Chart of Accounts must be initialized before selecting an account.'
  )
  .optional()
  .default('');

const f = (name, label, optionKey, extra = {}) => ({
  name,
  label,
  optionKey,
  ...extra,
});

export const PAYROLL_FIELD_GROUPS = [
  {
    key: 'journals',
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
      f('employee_receipt_journal', 'Employee Receipt Voucher', 'journals', {
        help: 'Money employees pay in to settle a loan. Falls back to the company receipt journal, then the default disbursement journal.',
      }),
    ],
  },
  {
    key: 'costs',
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
    key: 'liabilities',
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
        help:
          'What payroll withheld for meals, credited per cost centre. Use a liability ' +
          'if you collect from salary and settle with the caterer afterwards; use the ' +
          'mess advance asset if you pay the caterer first and recover from salary, so ' +
          'the credit clears that advance. Left empty it falls in with Other Deductions ' +
          'Payable, where it went before it had an account of its own.',
      }),
    ],
  },
  {
    key: 'employee-control',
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
    key: 'funding',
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

export const PAYROLL_CONFIG_FIELDS = PAYROLL_FIELD_GROUPS.flatMap((group) =>
  group.fields.map((field) => field.name)
);

export const PAYROLL_ACCOUNTING_SCHEMA = z.object({
  payroll_journal: requiredPayrollId('Payroll Journal'),
  disbursement_journal: optionalPayrollId,
  bank_payment_journal: optionalPayrollId,
  cash_payment_journal: optionalPayrollId,
  cheque_payment_journal: optionalPayrollId,
  employee_receipt_journal: optionalPayrollId,
  basic_salary_expense: requiredPayrollId('Basic Salary Expense'),
  allowance_expense_default: optionalPayrollId,
  overtime_expense: optionalPayrollId,
  bonus_expense: optionalPayrollId,
  salary_payable: requiredPayrollId('Salary Payable'),
  tax_payable: optionalPayrollId,
  other_deductions_payable_default: optionalPayrollId,
  mess_fooding_payable: optionalPayrollId,
  employee_loan_receivable: optionalPayrollId,
  employee_advance: optionalPayrollId,
  loan_interest_income: optionalPayrollId,
  default_payroll_bank_account: optionalPayrollId,
  default_cash_account: optionalPayrollId,
});

export const buildInitialPayrollFormData = (data = null) => {
  const next = {};
  PAYROLL_CONFIG_FIELDS.forEach((field) => {
    const val = data && data[field] !== undefined && data[field] !== null ? data[field] : '';
    next[field] = val !== '' ? String(val) : '';
  });
  return next;
};

export const toPayrollConfigPayload = (values) => {
  const payload = {};
  PAYROLL_CONFIG_FIELDS.forEach((field) => {
    const val = values?.[field];
    payload[field] = val === '' || val === undefined ? null : val;
  });
  return payload;
};

const formatPayrollOptions = (lookups, optionKey) => {
  if (optionKey === 'journals') {
    return (lookups?.journal || lookups?.journals || []).map((j) => ({
      value: String(j.id),
      label: `${j.code || j.short_code || ''} ${j.name || ''}`.trim(),
    }));
  }
  if (optionKey === 'bank_accounts') {
    return (lookups?.bank_accounts || []).map((b) => ({
      value: String(b.id),
      label: `${b.account_name} (${b.account_number})`,
    }));
  }
  return (lookups?.accounts || []).map((a) => ({
    value: String(a.id),
    label: `${a.code} — ${a.name}`,
  }));
};

export function buildPayrollAccountingFormConfig({ statusData } = {}) {
  const missing = Array.isArray(statusData?.missing) ? statusData.missing : [];

  return {
    modelName: 'Payroll Accounting Config',
    schema: PAYROLL_ACCOUNTING_SCHEMA,
    defaultValues: buildInitialPayrollFormData(),
    initialValues: buildInitialPayrollFormData,
    transformSubmit: toPayrollConfigPayload,
    sections: PAYROLL_FIELD_GROUPS.map((group) => ({
      key: group.key,
      title: group.title,
      icon: group.icon,
      subtitle: group.hint,
      fields: group.fields.map((field) => {
        const isMissing = missing.includes(field.name);
        return {
          name: field.name,
          label: isMissing ? `${field.label} (required, not set)` : field.label,
          type: 'dropdown',
          required: Boolean(field.required),
          placeholder: 'Not set',
          helperText: field.help,
          options: (lookups) => formatPayrollOptions(lookups, field.optionKey),
          col: 6,
        };
      }),
    })),
  };
}

export default buildPayrollAccountingFormConfig;
