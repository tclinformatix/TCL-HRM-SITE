import { defineGuide } from '../../schema.js'

/**
 * Company detail — src/app/(admin)/business-company/company/[id]/page.jsx
 * Edit modal anchors use this guide's prefix: the modal opens only from this page.
 */
export default defineGuide({
  key: 'company/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Details',
  entry: { row: 'company.list' },
  summary:
    'Everything about one company: legal and contact details, statements, logos and sister companies. Edit the company or review its change history from the Actions menu.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Companies are not deleted',
      body: 'There is no Delete for a company, because employees, payroll and accounting depend on it. To retire one, edit it and set **Status** to **Inactive**, **Suspended** or **Dissolved**.',
    },
    {
      title: 'Changes reach ERP',
      body: 'When you save, the updated company is sent to ERP automatically.',
    },
  ],
  actions: [
    {
      anchor: 'company/detail.header.actions',
      label: 'Actions',
      does: 'Opens the menu for this company: **Edit** and **Record Audit History** (every change to this company, by whom and when).',
    },
    {
      anchor: 'company/detail.overview',
      label: 'Company Overview',
      does: 'Names, short name, Employee ID prefix, type, group, status, registration and tax numbers, founded date and industries.',
    },
    {
      anchor: 'company/detail.contact',
      label: 'Contact & Location Information',
      does: 'Email, phone, website and the head-office address.',
    },
    {
      anchor: 'company/detail.profile',
      label: 'Corporate Profile & Statements',
      does: 'Tagline, description, mission and vision.',
    },
    {
      anchor: 'company/detail.brand',
      label: 'Brand & Visual Assets',
      does: 'Logos and favicon. Click an image to see it larger.',
    },
    {
      anchor: 'company/detail.sisters',
      label: 'Sister Companies in Group',
      does: 'Other companies in the same company group. Click one to open it. Shown only when the company belongs to a group that has others.',
    },
    {
      anchor: 'company/detail.edit.tab.general',
      label: 'General & Legal tab',
      does: 'Names, legal identity, type, group, status and industries.',
    },
    {
      anchor: 'company/detail.edit.tab.contact',
      label: 'Contact & Location tab',
      does: 'Email, phone, website and the head-office address.',
    },
    {
      anchor: 'company/detail.edit.tab.statements',
      label: 'Statements & Narrative tab',
      does: 'Tagline, description, mission and vision.',
    },
    {
      anchor: 'company/detail.edit.tab.brand',
      label: 'Brand Assets tab',
      does: 'Replace or add the logos and favicon.',
    },
    {
      anchor: 'company/detail.edit.submit',
      label: 'Save Changes (in the Edit form)',
      does: 'Saves your changes. Clearing an optional text field and saving empties it.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'company/detail.edit.field.name',
      group: 'General & Legal',
      label: 'Company Name',
      required: true,
      meaning: 'The name your organisation knows the company by. Shown in menus, lists and reports.',
    },
    {
      anchor: 'company/detail.edit.field.employee_id_prefix',
      group: 'General & Legal',
      label: 'Employee ID Prefix',
      meaning: 'The text every new Employee ID in this company starts with.',
      format: 'Up to 10 characters.',
      rules: 'Existing Employee IDs are not renamed, so changing it leaves old and new employees with different prefixes.',
    },
    {
      anchor: 'company/detail.edit.field.company_type',
      group: 'General & Legal',
      label: 'Company Type',
      required: true,
      meaning: 'The legal form of the company.',
    },
    {
      anchor: 'company/detail.edit.field.company_group',
      group: 'General & Legal',
      label: 'Company Group',
      meaning: 'The group this company belongs to. Clear it for a stand-alone company.',
      rules: 'A **parent / holding company** must belong to a group.',
    },
    {
      anchor: 'company/detail.edit.field.status',
      group: 'General & Legal',
      label: 'Status',
      meaning: '**Active**, **Inactive**, **Suspended** or **Dissolved**. This is how you retire a company, since it cannot be deleted.',
    },
    {
      anchor: 'company/detail.edit.field.is_parent_company',
      group: 'General & Legal',
      label: 'Is Parent / Holding Company',
      meaning: 'Turn on if this company owns or controls the others in its group.',
      rules: 'Requires a Company Group.',
    },
    {
      anchor: 'company/detail.edit.field.industries',
      group: 'General & Legal',
      label: 'Associated Industries',
      meaning: 'The industries the company works in.',
    },
    {
      anchor: 'company/detail.edit.field.email',
      group: 'Contact & Location',
      label: 'Email Address',
      meaning: 'The company’s general contact email. Must be a valid address.',
    },
    {
      anchor: 'company/detail.edit.field.country',
      group: 'Contact & Location',
      label: 'Country',
      meaning: 'The country the company is registered in. Changing it clears the City.',
    },
    {
      anchor: 'company/detail.edit.field.description',
      group: 'Statements & Narrative',
      label: 'Company Description',
      meaning: 'A short overview of what the company does.',
    },
    {
      anchor: 'company/detail.edit.field.brand_assets',
      group: 'Brand Assets',
      label: 'Logos and favicon',
      meaning: 'Main Logo, Banner Logo, Small Icon, Monochrome and Favicon.',
      format: 'PNG, JPEG, SVG or WebP. The favicon also accepts ICO.',
    },
  ],
  flows: [
    {
      id: 'edit-company',
      title: 'Edit a company',
      steps: [
        {
          anchor: 'company/detail.header.actions',
          title: 'Open the Actions menu',
          text: 'Click **Actions**, then **Edit**.',
          result: 'The **Edit Company** form opens with the current values.',
        },
        {
          anchor: 'company/detail.edit.tab.contact',
          title: 'Go to the right tab',
          text: 'Open the tab that holds the field you want to change.',
          next: 'click',
        },
        {
          anchor: 'company/detail.edit.submit',
          title: 'Save',
          text: 'Click **Save Changes**.',
          result: 'The page shows the new details and ERP receives the update.',
        },
      ],
    },
    {
      id: 'retire-company',
      title: 'Retire a company instead of deleting it',
      steps: [
        {
          anchor: 'company/detail.header.actions',
          title: 'Open Edit',
          text: 'Click **Actions**, then **Edit**.',
        },
        {
          anchor: 'company/detail.edit.field.status',
          title: 'Change the status',
          text: 'Set **Status** to **Inactive**, **Suspended** or **Dissolved**, then click **Save Changes**.',
          result: 'The company keeps its history and reports but is marked as no longer operating.',
        },
      ],
    },
  ],
  screens: [
    { id: 'detail', title: 'A company’s page' },
  ],
  faqs: [
    {
      q: 'Why is there no Delete button?',
      a: 'Companies hold employees, payroll and accounting records, so they cannot be deleted. Set the **Status** instead.',
    },
    {
      q: 'Why can’t I save as a parent company?',
      a: 'A parent / holding company must belong to a **Company Group**. Pick one, or turn the option off.',
    },
  ],
  related: ['company', 'company-location', 'company-group/detail'],
})
