import { defineGuide } from '../../schema.js'

/**
 * Loan Settings — src/app/(admin)/loan/loan-settings/
 */
export default defineGuide({
  key: 'loan-settings',
  version: 2,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'Loan Settings',
  route: '/loan/loan-settings',
  summary: 'Configure per-company loan rules — interest calculation toggle, default application template enforcement, and printable loan application templates.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'General rules',
      body: 'Under **General**, enable or disable interest calculation for the company and decide whether employees and HR must always use the default loan application template when downloading PDFs.',
    },
    {
      title: 'Interest on early settlement',
      body: 'With interest on, choose what an employee owes when paying off a loan early: interest up to the settlement date, all interest left on the schedule, or no further interest. Installments already due always owe their interest.',
    },
    {
      title: 'Application templates',
      body: 'Under **Application Templates**, author, duplicate, preview, and set the default PDF application layout rendered by the **Download Application** button on every loan details page.',
    },
  ],
  actions: [
    {
      anchor: 'loan-settings.company',
      label: 'Company selector',
      does: 'Switches the company whose loan rules and application templates are being configured.',
    },
    {
      anchor: 'loan-settings.general',
      label: 'General settings',
      does: 'Displays and saves company-wide loan rules including **Enable Interest**, the interest charged on early settlement, and **Enforce Default Template**.',
      permission: 'update',
    },
    {
      anchor: 'loan-settings.templates',
      label: 'Application templates',
      does: 'Lists company loan application templates with options to create, edit, duplicate, preview, or set a default template.',
    },
  ],
  flows: [
    {
      id: 'configure-loan-settings',
      title: 'Update company loan settings',
      steps: [
        {
          anchor: 'loan-settings.general',
          title: 'Review general toggles',
          text: 'Open **General** and toggle **Enable Interest** or **Enforce Default Template** as needed, then save.',
          result: 'Updated settings take effect immediately for new loans and application downloads.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'general',
      title: 'Loan Settings',
      caption: 'Per-company loan interest rules and application document templates.',
    },
  ],
  faqs: [
    {
      q: 'What happens when Enable Interest is turned off?',
      a: 'Payroll recovers principal installments only, even if a loan type stores a reference interest rate.',
    },
  ],
  related: ['loan-types', 'loan-management', 'my-loans'],
})
