import { defineGuide } from '../../schema.js'

/**
 * Salary Advance Settings — src/app/(admin)/salary/salary-advance-settings/
 */
export default defineGuide({
  key: 'salary-advance-settings',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Advance Settings',
  route: '/salary/salary-advance-settings',
  summary: 'Configure per-company Salary Advance rules — default application template enforcement and printable PDF templates for advance requests.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'General rules',
      body: 'Under **General**, decide whether advance applications must always use the company default template when HR or employees download the formal application PDF.',
    },
    {
      title: 'Application templates',
      body: 'Under **Application Templates**, create, customize, preview, duplicate, or mark a default formal application template used by **Download Application** on advance detail pages.',
    },
  ],
  actions: [
    {
      anchor: 'salary-advance-settings.company',
      label: 'Company selector',
      does: 'Switches the company whose salary advance settings and templates are being configured.',
    },
    {
      anchor: 'salary-advance-settings.general',
      label: 'General rules',
      does: 'Configures and saves company-wide advance rules such as **Enforce Default Template**.',
      permission: 'update',
    },
    {
      anchor: 'salary-advance-settings.templates',
      label: 'Application templates',
      does: 'Manages advance PDF application templates (create, edit, duplicate, preview, and set default).',
    },
  ],
  flows: [
    {
      id: 'configure-advance-settings',
      title: 'Configure Salary Advance rules and templates',
      steps: [
        {
          anchor: 'salary-advance-settings.general',
          title: 'Set general policy rules',
          text: 'Review **General** rules, adjust toggles such as **Enforce Default Template**, and save.',
          result: 'Updated policy rules apply immediately to advance requests and PDF exports.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'general',
      title: 'Advance Settings',
      caption: 'Per-company salary advance template rules and document templates.',
    },
  ],
  faqs: [
    {
      q: 'Why can employees not choose an application template on My Advances?',
      a: 'When **Enforce Default Template** is enabled, formal downloads automatically use the active company default template.',
    },
  ],
  related: ['my-advances', 'salary-advance-management', 'payroll-payment-collection-settings'],
})
