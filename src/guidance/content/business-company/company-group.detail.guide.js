import { defineGuide } from '../../schema.js'

/**
 * Company Group detail — src/app/(admin)/business-company/company-group/[id]/page.jsx
 * Edit modal anchors use this guide's prefix: the modal opens only from this page.
 */
export default defineGuide({
  key: 'company-group/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Group Details',
  entry: { row: 'company-group.list' },
  summary:
    'Everything about one company group: its overview, logos and the companies that belong to it. Edit the group or review its change history from the Actions menu.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Where companies are managed',
      body: 'Companies are added to a group from the **company’s** own form, not from here. This page only lists them; click one to open it.',
    },
  ],
  actions: [
    {
      anchor: 'company-group/detail.header.actions',
      label: 'Actions',
      does: 'Opens the menu for this group: **Edit** (change its details and images), **Delete** and **Record Audit History**. Delete is refused while the group still has companies.',
    },
    {
      anchor: 'company-group/detail.overview',
      label: 'Company Group Overview',
      does: 'Name, headquarters, founded date, website and description.',
    },
    {
      anchor: 'company-group/detail.brand',
      label: 'Brand & Logo Assets',
      does: 'The group’s logos and favicon. Click an image to see it larger.',
    },
    {
      anchor: 'company-group/detail.companies',
      label: 'Affiliated Companies',
      does: 'The companies in this group. Click a name to open that company.',
    },
    {
      anchor: 'company-group/detail.edit.submit',
      label: 'Save Changes (in the Edit form)',
      does: 'Saves your changes. Clearing a text field and saving empties it.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'company-group/detail.edit.field.name',
      label: 'Company Group Name',
      required: true,
      meaning: 'The name of the group.',
    },
    {
      anchor: 'company-group/detail.edit.field.website',
      label: 'Website',
      meaning: 'The group’s website. Must be a valid web address.',
    },
    {
      anchor: 'company-group/detail.edit.field.headquarters_country',
      label: 'Headquarters Country',
      meaning: 'Where the group is headquartered. Changing it clears the city.',
    },
  ],
  flows: [
    {
      id: 'edit-group',
      title: 'Edit a group',
      steps: [
        {
          anchor: 'company-group/detail.header.actions',
          title: 'Open the Actions menu',
          text: 'Click **Actions**, then **Edit**.',
          result: 'The **Edit Company Group** form opens with the current values.',
        },
        {
          anchor: 'company-group/detail.edit.field.name',
          title: 'Change the details',
          text: 'Update the fields you need. Required fields are marked with a red star.',
        },
        {
          anchor: 'company-group/detail.edit.submit',
          title: 'Save changes',
          text: 'Click **Save Changes**.',
          result: 'The page shows the new details.',
        },
      ],
    },
    {
      id: 'open-company',
      title: 'Open an affiliated company',
      steps: [
        {
          anchor: 'company-group/detail.companies',
          title: 'Find the company',
          text: 'In **Affiliated Companies**, click the company’s name.',
          result: 'The company’s detail page opens.',
        },
      ],
    },
  ],
  screens: [{ id: 'detail', title: 'A company group’s page' }],
  faqs: [
    {
      q: 'Why can’t I delete this group?',
      a: 'It still has companies. Move them out of the group first.',
    },
  ],
  related: ['company-group', 'company'],
})
