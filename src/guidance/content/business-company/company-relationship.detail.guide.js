import { defineGuide } from '../../schema.js'

/**
 * Company Relationship detail — src/app/(admin)/business-company/company-relationship/[id]/page.jsx
 */
export default defineGuide({
  key: 'company-relationship/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Relationship Details',
  entry: { row: 'company-relationship.list' },
  summary:
    'One relationship between two companies: who is on each side, the type, ownership share and dates, with each company’s wider network below.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'What can be edited',
      body: 'The type, ownership share, dates and notes can be edited. The two companies are fixed once the relationship exists; to change them, delete it and create a new one.',
    },
  ],
  actions: [
    {
      anchor: 'company-relationship/detail.header.actions',
      label: 'Actions',
      does: 'Opens the menu for this relationship: **Edit**, **Delete** and **Record Audit History**.',
    },
    {
      anchor: 'company-relationship/detail.flow',
      label: 'Relationship flow',
      does: 'The source company, the relationship type and the target company shown as a picture, with the ownership stake if one is set.',
    },
    {
      anchor: 'company-relationship/detail.specs',
      label: 'Relationship Specifications',
      does: 'Source and target company, type, ownership percentage, start and end dates, validity status, notes and when it was created and last updated.',
    },
    {
      anchor: 'company-relationship/detail.network',
      label: 'Corporate Hierarchy & Related Network',
      does: 'Other relationships of each of the two companies, so you can see where this one fits.',
    },
  ],
  flows: [
    {
      id: 'edit-relationship',
      title: 'Change a relationship',
      steps: [
        {
          anchor: 'company-relationship/detail.header.actions',
          title: 'Open Edit',
          text: 'Click **Actions**, then **Edit**.',
          result: 'The **Edit Relationship** form opens with the current values.',
        },
        {
          anchor: 'company-relationship/detail.specs',
          title: 'Save and check',
          text: 'Change the type, ownership, dates or notes, then click **Save Changes**. The specifications update.',
        },
      ],
    },
  ],
  screens: [{ id: 'detail', title: 'A relationship’s page' }],
  faqs: [
    {
      q: 'Why is the relationship marked expired?',
      a: 'Its **End Date** has passed. Edit the end date or clear it to make it active again.',
    },
  ],
  related: ['company-relationship', 'company/detail'],
})
