import { defineGuide } from '../../schema.js'

/**
 * Requisition Summarizer — src/app/(admin)/requisition-management/requisition-summarizer/
 */
export default defineGuide({
  key: 'requisition-summarizer',
  version: 1,
  updated: '2026-12-06',
  module: 'Requisition Management',
  title: 'Requisition Summarizer',
  route: '/requisition-management/requisition-summarizer',
  summary:
    'Generate, review, hand-edit, and export the consolidated daily Top Sheet summarizing every project’s requisition totals, paid amounts, and due balances.',
  audience: 'Management, finance controllers, and project coordinators.',
  sections: [
    {
      title: 'Top Sheet generation and manual edits',
      body: 'Click **Generate Summary** to compile each project’s daily lines into concise Top Sheet particulars. Unchanged projects are skipped automatically unless you force regeneration, and manually edited rows confirm before being overwritten.',
    },
  ],
  actions: [
    {
      anchor: 'requisition-summarizer.filters',
      label: 'Company & Date bar',
      does: 'Selects the company and date, and links directly to Daily Site Requisitions for the same day.',
    },
    {
      anchor: 'requisition-summarizer.analytics',
      label: 'Daily summary analytics',
      does: 'Shows daily demand totals, paid vs. due breakdown, and project-level trends.',
    },
    {
      anchor: 'requisition-summarizer.top_sheet',
      label: 'Top Sheet workspace',
      does: 'Generate AI/rule-based summaries, edit particulars or remarks inline, inspect audit history, and export formatted one-page PDF, PNG, or Excel top sheets.',
    },
  ],
  screens: [
    {
      id: 'top_sheet',
      title: 'Requisition Summarizer',
      caption: 'Daily Top Sheet generation, analytics, and export studio.',
    },
  ],
  related: ['daily-site-requisitions', 'requisition-reports'],
})
