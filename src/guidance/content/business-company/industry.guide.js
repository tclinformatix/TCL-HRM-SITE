import { defineGuide } from '../../schema.js'

/**
 * Industry Management — src/app/(admin)/business-company/industry/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (Industry)
 * and business_company/utils/utils_industry.py (delete rule).
 */
export default defineGuide({
  key: 'industry',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Industry Management',
  route: '/business-company/industry',
  summary:
    'Industries are the business sectors your companies work in, such as Construction or Information Technology. This is a short list you set up once; the Company form then lets you pick from it.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Why set this up first',
      body: 'The **Create Company** form only offers industries that already exist, so add the ones you need before you add companies.',
    },
    {
      title: 'Changing and removing',
      body: 'Use the row menu to **Edit** or **Delete** an industry. An industry that any company still uses cannot be deleted — remove it from those companies first.',
    },
  ],
  actions: [
    {
      anchor: 'industry.filters.create',
      label: 'Create Industry',
      does: 'Opens the form to add an industry.',
      permission: 'create',
    },
    {
      anchor: 'industry.filter.industry_type',
      label: 'Industry Type filter',
      does: 'Shows only industries of the chosen type.',
    },
    {
      anchor: 'industry.filters.reset',
      label: 'Reset',
      does: 'Clears the Industry Type filter. It is greyed out while no filter is applied.',
    },
    {
      anchor: 'industry.filters.more',
      label: 'More Actions',
      does: 'Opens extra tools. **Feature Audit History** lists every change made to any industry, by whom and when.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'industry.list.search',
      label: 'Search',
      does: 'Finds industries by name or description as you type.',
    },
    {
      anchor: 'industry.list',
      label: 'Industry List',
      does: 'One row per industry. The row menu has **Edit**, **Delete** and **Record Audit History** (the change log of that one industry).',
    },
    {
      anchor: 'industry.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'industry.create.submit',
      label: 'Create Industry (in the form)',
      does: 'Saves the industry. It stays disabled until **Industry Name** and **Industry Type** are filled.',
      permission: 'create',
    },
    {
      anchor: 'industry.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'industry.create.field.name',
      label: 'Industry Name',
      required: true,
      meaning: 'The name companies will show for this industry.',
      format: 'Up to 100 characters.',
      rules: 'Must be unique across all industries.',
      example: 'Civil Construction',
    },
    {
      anchor: 'industry.create.field.industry_type',
      label: 'Industry Type',
      required: true,
      meaning: 'The broad sector the industry belongs to, such as Construction, Finance, Healthcare or Other. It groups industries and drives the filter on this page.',
    },
    {
      anchor: 'industry.create.field.description',
      label: 'Description',
      meaning: 'A note on what the industry covers. Optional.',
    },
  ],
  flows: [
    {
      id: 'create-industry',
      title: 'Add an industry',
      steps: [
        {
          anchor: 'industry.filters.create',
          title: 'Open the form',
          text: 'Click **Create Industry**.',
          result: 'The **Create Industry** form opens.',
          next: 'click',
        },
        {
          anchor: 'industry.create.field.name',
          title: 'Name it',
          text: 'In **Industry Name**, type a name that is not already in the list.',
          fill: 'Civil Construction',
        },
        {
          anchor: 'industry.create.field.industry_type',
          title: 'Pick the sector',
          text: 'In **Industry Type**, choose the closest sector, or **Other**.',
        },
        {
          anchor: 'industry.create.submit',
          title: 'Save',
          text: 'Click **Create Industry**.',
          result: 'The industry appears in the list and can be picked on the Company form.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Industry Management page', caption: 'Find, filter and manage industries.' },
    { id: 'create', title: 'Create Industry', open: ['industry.filters.create'] },
  ],
  faqs: [
    {
      q: 'Why can’t I delete an industry?',
      a: 'One or more companies still use it. Open those companies, remove the industry from **Associated Industries**, then delete it.',
    },
    {
      q: 'Why does saving say the name already exists?',
      a: 'Industry names are unique. Search the list for the name — it may already be there, possibly under a different type.',
    },
  ],
  related: ['company', 'company-group'],
})
