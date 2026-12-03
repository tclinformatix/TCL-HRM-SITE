import { defineGuide } from '../../schema.js'

/**
 * Early Payout Settings — src/app/(admin)/salary/early-payout-settings/
 */
export default defineGuide({
  key: 'payroll-payment-collection-settings',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Early Payout Settings',
  route: '/salary/early-payout-settings',
  summary: 'Configure per-company Early Payout approval rules, default application template enforcement, and printable application PDF templates.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'General rules',
      body: 'Under **General**, decide whether early payout requests must use the default application template when exporting formal PDFs.',
    },
    {
      title: 'Application templates',
      body: 'Under **Application Templates**, design, preview, duplicate, or set the default Early Payout application template used on detail pages.',
    },
  ],
  actions: [
    {
      anchor: 'payroll-payment-collection-settings.company',
      label: 'Company selector',
      does: 'Switches the company whose early payout configuration and templates are displayed.',
    },
    {
      anchor: 'payroll-payment-collection-settings.general',
      label: 'General settings',
      does: 'Updates and saves Early Payout policy toggles such as **Enforce Default Template**.',
      permission: 'update',
    },
    {
      anchor: 'payroll-payment-collection-settings.templates',
      label: 'Application templates',
      does: 'Lists company templates with create, edit, duplicate, preview, and default assignment controls.',
    },
  ],
  flows: [
    {
      id: 'configure-early-payout-settings',
      title: 'Update early payout template settings',
      steps: [
        {
          anchor: 'payroll-payment-collection-settings.general',
          title: 'Save policy rules',
          text: 'Inspect **General** settings, update default template enforcement if required, and save.',
          result: 'Updated template rules take effect immediately on Early Payout detail pages.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'general',
      title: 'Early Payout Settings',
      caption: 'Per-company early payout template rules and formal PDF layouts.',
    },
  ],
  related: [
    'my-payroll-payment-collection',
    'employee-payroll-payment-collection-request',
    'salary-advance-settings',
  ],
})
