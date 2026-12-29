import { defineGuide } from '../../schema.js'

/**
 * Loan Calculator — src/app/(admin)/loan/loan-calculator/
 */
export default defineGuide({
  key: 'loan-calculator',
  version: 2,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'Loan Calculator',
  route: '/loan/loan-calculator',
  summary: 'Four interactive tools for modeling employee loans: monthly installment estimate, full amortization schedule, employee eligibility check (with one-click apply), and early settlement payoff.',
  audience: 'HR, Payroll, and managers.',
  sections: [
    {
      title: 'Flat Rate vs Reducing Balance',
      body: '**Flat Rate (Simple Interest)** charges annual interest on the full original principal across the entire term. **Reducing Balance (EMI)** recalculates interest each month on the remaining principal.',
    },
    {
      title: 'Eligibility to application',
      body: 'When an employee passes **Eligibility Check** and you hold Loan Management create permission, click **Apply for This Loan** to open a pre-filled loan application directly.',
    },
  ],
  actions: [
    {
      anchor: 'loan-calculator.company',
      label: 'Company selector',
      does: 'Selects the company whose employees, loan types, and active loans appear in Eligibility Check and Early Settlement.',
    },
    {
      anchor: 'loan-calculator.tabs',
      label: 'Calculator tabs',
      does: 'Switches between **Installment Calculator**, **Amortization Schedule**, **Eligibility Check**, and **Early Settlement** while keeping visited results intact.',
    },
    {
      anchor: 'loan-calculator.installment',
      label: 'Installment Calculator',
      does: 'Computes monthly payment, total payable, total interest, and effective rate for a loan amount, annual interest rate, and tenure.',
      permission: 'calculate',
    },
    {
      anchor: 'loan-calculator.schedule',
      label: 'Amortization Schedule',
      does: 'Generates an installment-by-installment breakdown of principal, interest, and closing balance starting from a chosen date.',
      permission: 'calculate',
    },
    {
      anchor: 'loan-calculator.eligibility',
      label: 'Eligibility Check',
      does: 'Checks whether an employee qualifies for a chosen loan type and amount against policy ceilings and existing monthly obligations.',
      permission: 'calculate',
    },
    {
      anchor: 'loan-calculator.settlement',
      label: 'Early Settlement',
      does: 'Calculates remaining principal, accrued interest, optional penalty, and total payoff for closing an active loan on a target date. **Settle This Loan** starts the settlement at the company\'s own terms.',
      permission: 'calculate',
    },
  ],
  flows: [
    {
      id: 'calculate-installment',
      title: 'Estimate a monthly installment',
      steps: [
        {
          anchor: 'loan-calculator.installment',
          title: 'Enter loan terms and calculate',
          text: 'Enter the **Loan Amount**, **Annual Interest Rate (%)**, **Total Installments**, and **Calculation Method**, then click **Calculate**.',
          result: 'Monthly payment, total payable, total interest, and effective rate appear on the right.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'calculator',
      title: 'Loan Calculator',
      caption: 'Four tabs covering installment estimates, amortization schedules, eligibility checks, and early settlement.',
    },
  ],
  related: ['loan-types', 'loan-management', 'loan-repayments'],
})
