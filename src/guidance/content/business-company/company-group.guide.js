import { defineGuide } from '../../schema.js'

/**
 * Company Groups — src/app/(admin)/business-company/company-group/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (CompanyGroup)
 * and utils_company_group.py (delete rule).
 */
export default defineGuide({
  key: 'company-group',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Groups',
  route: '/business-company/company-group',
  summary:
    'A company group is the parent organisation that several of your companies belong to, such as a holding group. Setting one up is optional: a stand-alone company does not need it. Create the group first if you want to pick it on the Company form.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Do I need one?',
      body: 'Only if you run more than one company under a common owner. Companies in the same group are shown as **sister companies** on each other’s pages.',
    },
    {
      title: 'Removing a group',
      body: 'A group that still has companies cannot be deleted. Move or remove those companies from the group first.',
    },
  ],
  actions: [
    {
      anchor: 'company-group.filters.create',
      label: 'Create Company Group',
      does: 'Opens the form to add a group.',
      permission: 'create',
    },
    {
      anchor: 'company-group.filters.more',
      label: 'More Actions',
      does: 'Opens extra tools. **Feature Audit History** lists every change made to any company group, by whom and when.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'company-group.list.search',
      label: 'Search',
      does: 'Finds groups by name, city or website as you type.',
    },
    {
      anchor: 'company-group.list',
      label: 'Company Group List',
      does: 'One row per group. Click a row to open the group. The row menu also has **Delete** and **Record Audit History**.',
    },
    {
      anchor: 'company-group.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'company-group.create.submit',
      label: 'Create Company Group (in the form)',
      does: 'Saves the group. If the website is not a valid address, the form tells you and does not save.',
      permission: 'create',
    },
    {
      anchor: 'company-group.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'company-group.create.field.name',
      label: 'Company Group Name',
      required: true,
      meaning: 'The name of the group, as your organisation knows it.',
      example: 'Apex Holdings',
    },
    {
      anchor: 'company-group.create.field.website',
      label: 'Website',
      meaning: 'The group’s website.',
      rules: 'Must be a valid web address.',
      example: 'https://example.com',
    },
    {
      anchor: 'company-group.create.field.founded_date',
      label: 'Founded Date',
      meaning: 'The date the group was established.',
    },
    {
      anchor: 'company-group.create.field.headquarters_country',
      label: 'Headquarters Country',
      meaning: 'The country the group is headquartered in.',
      rules: 'Changing the country clears the city.',
    },
    {
      anchor: 'company-group.create.field.headquarters_city',
      label: 'Headquarters City',
      meaning: 'The city of the group’s head office.',
      rules: 'Pick from the list for the chosen country, or click **Type manually** if the city is not listed.',
    },
    {
      anchor: 'company-group.create.field.description',
      label: 'Description',
      meaning: 'A short overview of the group and what it does.',
    },
    {
      anchor: 'company-group.create.field.brand_assets',
      label: 'Brand and logo images',
      meaning: 'Images used to brand the group: **Main Logo** (1080×1080), **Banner Logo** (2048×2048), **Small Icon** (180×180) and **Favicon** (32×32).',
      format: 'PNG, JPEG, SVG or WebP. The favicon also accepts ICO.',
      rules: 'All images are optional. Click a tile or drop a file onto it.',
    },
  ],
  flows: [
    {
      id: 'create-group',
      title: 'Add a company group',
      summary: 'Only **Company Group Name** is required.',
      steps: [
        {
          anchor: 'company-group.filters.create',
          title: 'Open the form',
          text: 'Click **Create Company Group**.',
          result: 'The **Create Company Group** form opens.',
          next: 'click',
        },
        {
          anchor: 'company-group.create.field.name',
          title: 'Name the group',
          text: 'In **Company Group Name**, type the group’s name.',
          fill: 'Demo Holdings',
        },
        {
          anchor: 'company-group.create.field.headquarters_country',
          title: 'Optional: headquarters',
          text: 'Choose the **Headquarters Country**, then the city.',
        },
        {
          anchor: 'company-group.create.submit',
          title: 'Save',
          text: 'Click **Create Company Group**.',
          result: 'The group appears in the list. Companies can now be assigned to it.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Company Groups page', caption: 'Find and open company groups.' },
    { id: 'create', title: 'Create Company Group', open: ['company-group.filters.create'] },
  ],
  faqs: [
    {
      q: 'How do I put a company into a group?',
      a: 'Pick the group in **Company Group** on the company’s form, or edit the company later from its detail page.',
    },
    {
      q: 'Why can’t I delete a group?',
      a: 'It still has companies. Move them to another group (or none) first.',
    },
  ],
  related: ['company-group/detail', 'company'],
})
