import { defineGuide } from '../../schema.js'

/**
 * Termination Policy — src/app/(admin)/offboarding/termination-policy/
 */
export default defineGuide({
  key: 'company-termination-policy-settings',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Termination Policy',
  route: '/offboarding/termination-policy',
  summary: 'Defines the notice period rules a company applies when initiating an employee termination, along with default calendar notice days and guidelines.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Create at least one termination policy for each company before recording employee terminations. Selecting a policy automatically sets the default notice period days on the termination form.',
    },
  ],
  actions: [
    {
      anchor: 'company-termination-policy-settings.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose termination policies are listed.',
    },
    {
      anchor: 'company-termination-policy-settings.filters.create',
      label: 'Create Termination Policy',
      does: 'Opens the form to add a new termination policy.',
      permission: 'create',
    },
    {
      anchor: 'company-termination-policy-settings.list',
      label: 'Termination policies list',
      does: 'Lists every termination policy for the selected company with its notice duration and linked termination count. Click a row to open its details page.',
    },
    {
      anchor: 'company-termination-policy-settings.list.search',
      label: 'Search',
      does: 'Finds policies by notice period name or description.',
    },
    {
      anchor: 'company-termination-policy-settings.create.submit',
      label: 'Create Policy',
      does: 'Saves the termination policy and opens its details page.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'company-termination-policy-settings.create.field.company',
      group: 'Policy Details',
      label: 'Company',
      required: true,
      meaning: 'The company that owns this termination policy.',
    },
    {
      anchor: 'company-termination-policy-settings.create.field.notice_period_name',
      group: 'Policy Details',
      label: 'Notice Period Name',
      required: true,
      meaning: 'Label shown on termination forms when selecting a notice period policy.',
      format: 'Up to 100 characters.',
      example: 'Immediate Termination (0 Days)',
    },
    {
      anchor: 'company-termination-policy-settings.create.field.notice_period_days',
      group: 'Policy Details',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Default notice duration in calendar days (0 to 365).',
      example: '30',
    },
    {
      anchor: 'company-termination-policy-settings.create.field.description',
      group: 'Policy Details',
      label: 'Description',
      meaning: 'Optional policy terms, severance conditions, or guidelines.',
    },
  ],
  flows: [
    {
      id: 'create-termination-policy',
      title: 'Create a termination policy',
      steps: [
        {
          anchor: 'company-termination-policy-settings.filters.create',
          title: 'Open the form',
          text: 'Click **Create Termination Policy**.',
          next: 'click',
        },
        {
          anchor: 'company-termination-policy-settings.create.field.notice_period_name',
          title: 'Name the policy',
          text: 'Enter the **Notice Period Name**.',
          fill: 'Standard Termination Notice',
        },
        {
          anchor: 'company-termination-policy-settings.create.field.notice_period_days',
          title: 'Set the duration',
          text: 'Enter **Notice Period (Days)**.',
          fill: '30',
        },
        {
          anchor: 'company-termination-policy-settings.create.submit',
          title: 'Save',
          text: 'Click **Create Policy**.',
          result: 'The policy is saved and available in Employee Termination Management.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Termination Policy',
      caption: 'All termination policies configured for the selected company.',
    },
    {
      id: 'create',
      title: 'Create Termination Policy',
      open: ['company-termination-policy-settings.filters.create'],
    },
  ],
  related: ['company-termination-policy-settings/detail', 'employee-termination-management'],
})
