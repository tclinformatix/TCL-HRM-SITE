import { defineGuide } from '../../schema.js'

/**
 * Daily Site Requisitions — src/app/(admin)/requisition-management/daily-site-requisitions/
 */
export default defineGuide({
  key: 'daily-site-requisitions',
  version: 1,
  updated: '2026-12-06',
  module: 'Requisition Management',
  title: 'Daily Site Requisitions',
  route: '/requisition-management/daily-site-requisitions',
  summary:
    'Assemble, group, edit, and export each project’s daily requisition line items (Diesel, BOQ Items, Sub-contractor Fooding, Staff Mess, Overhead) before generating the management Top Sheet.',
  audience: 'Site coordinators, project accountants, and operations admins.',
  sections: [
    {
      title: 'Feeding the Top Sheet',
      body: 'Lines added here (either manually or from a requisition’s detail page) are grouped by project and header type for the selected date. Use the **Requisition Summarizer** shortcut in the filter bar to generate the consolidated Top Sheet for that exact company and day.',
    },
  ],
  actions: [
    {
      anchor: 'daily-site-requisitions.filters',
      label: 'Company & Date bar',
      does: 'Chooses the active company and reporting date, and links directly to the Requisition Summarizer for the same day.',
    },
    {
      anchor: 'daily-site-requisitions.list',
      label: 'Grouped daily line items',
      does: 'Displays daily requisition lines grouped by project and header type, with add, edit, bulk-delete, audit history, and one-page PDF/PNG/Excel export.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Daily Site Requisitions',
      caption: 'Daily site requisition lines grouped by project and category.',
    },
  ],
  related: ['requisition-summarizer', 'requisition-list'],
})
