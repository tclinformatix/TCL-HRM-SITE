import { defineGuide } from '../../schema.js'

/**
 * Resignation Policy — src/app/(admin)/offboarding/resignation-policy/
 */
export default defineGuide({
  key: 'company-resignation-policy-settings',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Resignation Policy',
  route: '/offboarding/resignation-policy',
  summary: 'Defines the notice period rules a company offers when an employee resigns — such as Standard Notice, Probation Notice, or Payment in Lieu — and how many calendar days each requires.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Set up at least one resignation policy per company before employees or HR file resignation requests. Every resignation request picks one of these policies to determine its standard notice period.',
    },
    {
      title: 'Notice days and payment in lieu',
      body: 'Each policy sets a **Notice Period (Days)** from 0 to 365 calendar days. When a policy name includes “lieu” (for example **Payment in Lieu**), resignation forms prompt for the compensation amount.',
    },
  ],
  actions: [
    {
      anchor: 'company-resignation-policy-settings.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose resignation policies are listed.',
    },
    {
      anchor: 'company-resignation-policy-settings.filters.create',
      label: 'Create Resignation Policy',
      does: 'Opens the form to add a new resignation notice policy.',
      permission: 'create',
    },
    {
      anchor: 'company-resignation-policy-settings.list',
      label: 'Resignation policies list',
      does: 'Lists every policy for the selected company with its notice period days and linked resignation count. Click a row to open its details page.',
    },
    {
      anchor: 'company-resignation-policy-settings.list.search',
      label: 'Search',
      does: 'Finds policies by notice period name or description.',
    },
    {
      anchor: 'company-resignation-policy-settings.create.submit',
      label: 'Create Policy',
      does: 'Saves the resignation policy and opens its details page.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'company-resignation-policy-settings.create.field.company',
      group: 'Policy Details',
      label: 'Company',
      required: true,
      meaning: 'The company that uses this resignation notice policy.',
    },
    {
      anchor: 'company-resignation-policy-settings.create.field.notice_period_name',
      group: 'Policy Details',
      label: 'Notice Period Name',
      required: true,
      meaning: 'Label shown when choosing a notice policy on resignation forms.',
      format: 'Up to 100 characters.',
      example: 'Standard Notice Period',
    },
    {
      anchor: 'company-resignation-policy-settings.create.field.notice_period_days',
      group: 'Policy Details',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Default number of calendar days between notice start date and last working day.',
      format: 'Whole number from 0 to 365.',
      example: '30',
    },
    {
      anchor: 'company-resignation-policy-settings.create.field.description',
      group: 'Policy Details',
      label: 'Description',
      meaning: 'Optional terms, eligibility notes, or guidelines for this policy.',
    },
  ],
  flows: [
    {
      id: 'create-resignation-policy',
      title: 'Create a resignation policy',
      steps: [
        {
          anchor: 'company-resignation-policy-settings.filters.create',
          title: 'Open the form',
          text: 'Click **Create Resignation Policy**.',
          next: 'click',
        },
        {
          anchor: 'company-resignation-policy-settings.create.field.notice_period_name',
          title: 'Name the policy',
          text: 'Enter a clear **Notice Period Name**.',
          fill: 'Standard Notice Period',
        },
        {
          anchor: 'company-resignation-policy-settings.create.field.notice_period_days',
          title: 'Set the notice duration',
          text: 'Enter the number of **Notice Period (Days)**.',
          fill: '30',
        },
        {
          anchor: 'company-resignation-policy-settings.create.submit',
          title: 'Save',
          text: 'Click **Create Policy**.',
          result: 'The policy is saved and ready to select on resignation requests.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Resignation Policy',
      caption: 'All resignation notice policies configured for the selected company.',
    },
    {
      id: 'create',
      title: 'Create Resignation Policy',
      open: ['company-resignation-policy-settings.filters.create'],
    },
  ],
  faqs: [
    {
      q: 'Can I delete a policy already linked to resignations?',
      a: 'Policies that are referenced by existing resignation requests cannot be deleted to preserve offboarding history.',
    },
  ],
  related: [
    'company-resignation-policy-settings/detail',
    'employee-resignation-request',
    'employee-resignation-management',
  ],
})
