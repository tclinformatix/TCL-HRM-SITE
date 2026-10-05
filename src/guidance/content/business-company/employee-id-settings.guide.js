import { defineGuide } from '../../schema.js'

/**
 * Employee ID Settings — src/app/(admin)/business-company/employee-id-settings/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (EmployeeIDCreationSettings).
 * Row-menu tools (Test Preview, Generate, Analyze) are described, not opened: they write audit rows.
 */
export default defineGuide({
  key: 'employee-id-settings',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Employee ID Settings',
  route: '/business-company/employee-id-settings',
  summary:
    'Employee ID Settings decide how each new employee’s ID is built for a company: which prefixes it includes, its format, and how the number part looks. Each company has exactly one setting, and it must exist and be active before you add the company’s first employee.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Set this up before adding employees',
      body: 'When an employee is created without a manual ID, Nexora builds one from this setting. With no active setting for the company, that fails. Set up the company’s **Locations** (and **Departments**, if you use their prefixes) first, because their prefixes are part of the ID.',
    },
    {
      title: 'How an ID is put together',
      body: 'Prefix segments (company, location, department) plus a number. The company part comes from the company’s **Employee ID Prefix**. The number is the next free one for that combination, found by looking at the IDs already in use, so nothing is stored or reserved in advance.',
    },
    {
      title: 'Tools in the row menu',
      body: '**Test Preview** shows what an ID would look like. **Generate Employee ID** shows the next available ID for a location. **Analyze Sequence** reports the highest number already used. They do not create an employee, but each use leaves an audit entry.',
    },
  ],
  actions: [
    {
      anchor: 'employee-id-settings.filter.company',
      label: 'Company filter',
      does: 'Shows the setting of the chosen company.',
    },
    {
      anchor: 'employee-id-settings.filter.id_format',
      label: 'ID Format filter',
      does: 'Shows only settings that use the chosen format template.',
    },
    {
      anchor: 'employee-id-settings.filter.status',
      label: 'Status filter',
      does: 'Shows only active or only inactive settings.',
    },
    {
      anchor: 'employee-id-settings.filters.create',
      label: 'Create ID Settings',
      does: 'Opens the form to set up the ID format for a company. A company that already has settings cannot get a second one — edit the existing one.',
      permission: 'create',
    },
    {
      anchor: 'employee-id-settings.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-id-settings.filters.more',
      label: 'More Actions',
      does: 'Opens extra tools. **Feature Audit History** lists every change made to ID settings, by whom and when.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'employee-id-settings.list.search',
      label: 'Search',
      does: 'Finds settings by company or format as you type.',
    },
    {
      anchor: 'employee-id-settings.list',
      label: 'Employee ID Settings list',
      does: 'One row per company, showing the format, prefixes, length, start number and a sample ID. Click a row to open it. The row menu has **View Details**, **Analyze Sequence**, **Test Preview**, **Generate Employee ID** and **Record Audit History**.',
    },
    {
      anchor: 'employee-id-settings.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'employee-id-settings.create.submit',
      label: 'Create Settings (in the form)',
      does: 'Saves the setting. It stays disabled until a company and a format are set, and while the form shows a Configuration Notice.',
      permission: 'create',
    },
    {
      anchor: 'employee-id-settings.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'employee-id-settings.create.field.company',
      label: 'Company',
      required: true,
      meaning: 'The company these settings apply to. One setting per company.',
    },
    {
      anchor: 'employee-id-settings.create.field.preview',
      label: 'Live sample',
      meaning: 'A made-up ID built from your choices as you change them, so you can see the shape before saving. The location and department parts are placeholders.',
    },
    {
      anchor: 'employee-id-settings.create.field.prefixes',
      label: 'Prefix Segments to Include',
      meaning: 'Tick which parts the ID starts with: **Company Prefix**, **Location Prefix**, **Department Prefix**.',
      rules: 'The format template below must use the same segments; the form warns you when they disagree.',
    },
    {
      anchor: 'employee-id-settings.create.field.id_format',
      label: 'ID Format Template',
      required: true,
      meaning: 'The pattern IDs follow, such as Company + Location + Number. Pick one from the list.',
      rules: 'Choose from the listed templates. The **Custom** option lets you write your own with the tags shown, but the server may refuse a template that is not in its list.',
    },
    {
      anchor: 'employee-id-settings.create.field.id_length',
      label: 'Numeric Length (1 - 10)',
      meaning: 'How many digits the number part has.',
      format: 'A whole number from 1 to 10.',
      example: '4 gives 0001',
    },
    {
      anchor: 'employee-id-settings.create.field.padding_type',
      label: 'Padding Style',
      meaning: '**Zero Padding** fills the number with leading zeros (001, 002). **No Padding** does not (1, 2).',
    },
    {
      anchor: 'employee-id-settings.create.field.starting_number',
      label: 'Starting Number',
      meaning: 'The first number used when there are no matching IDs yet.',
      format: 'A whole number, 1 or more.',
    },
    {
      anchor: 'employee-id-settings.create.field.separator',
      label: 'Separator (Optional)',
      meaning: 'Text placed between the parts, such as a hyphen or underscore. Leave empty for none.',
      format: 'Up to 5 characters.',
    },
    {
      anchor: 'employee-id-settings.create.field.case_format',
      label: 'Prefix Case',
      meaning: 'Whether the prefix letters are written in UPPERCASE, lowercase, Title Case or as typed.',
    },
    {
      anchor: 'employee-id-settings.create.field.toggles',
      label: 'Analyze Existing IDs / Allow Duplicate IDs / Is Active',
      meaning: '**Analyze Existing IDs** continues after the highest number already used. **Allow Duplicate IDs** lets an ID repeat (not recommended). **Is Active** turns the setting on; an inactive setting cannot be used to create employees.',
    },
  ],
  flows: [
    {
      id: 'create-settings',
      title: 'Set up Employee IDs for a company',
      summary: 'Do this once per company, before adding its employees.',
      steps: [
        {
          anchor: 'employee-id-settings.filters.create',
          title: 'Open the form',
          text: 'Click **Create ID Settings**.',
          result: 'The **Create Employee ID Settings** form opens with a live sample at the top.',
          next: 'click',
        },
        {
          anchor: 'employee-id-settings.create.field.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company.',
        },
        {
          anchor: 'employee-id-settings.create.field.prefixes',
          title: 'Choose the segments',
          text: 'Tick the prefixes the ID should include. Watch the live sample change.',
        },
        {
          anchor: 'employee-id-settings.create.field.id_format',
          title: 'Choose the format',
          text: 'In **ID Format Template**, pick the template that matches your segments.',
        },
        {
          anchor: 'employee-id-settings.create.field.id_length',
          title: 'Set the number length',
          text: 'In **Numeric Length**, choose how many digits the number has.',
        },
        {
          anchor: 'employee-id-settings.create.submit',
          title: 'Save',
          text: 'Click **Create Settings**.',
          result: 'The company can now get automatic Employee IDs.',
        },
      ],
    },
    {
      id: 'test-an-id',
      title: 'Check what an ID will look like',
      steps: [
        {
          anchor: 'employee-id-settings.list',
          title: 'Open the row menu',
          text: 'On the company’s row, open the menu and choose **Test Preview** to see a sample for a location, or **Generate Employee ID** to see the next available ID.',
          result: 'The ID is only shown. Nothing is reserved and no employee is created.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Employee ID Settings page', caption: 'One setting per company.' },
    { id: 'create', title: 'Create Employee ID Settings', open: ['employee-id-settings.filters.create'] },
  ],
  faqs: [
    {
      q: 'Employee creation says no ID settings exist.',
      a: 'The company has no setting, or its setting is inactive. Create or activate it here.',
    },
    {
      q: 'Does Generate Employee ID reserve the number?',
      a: 'No. It shows the next free ID at that moment. The number is only taken when an employee is saved with it.',
    },
    {
      q: 'Will changing the settings rename existing employees?',
      a: 'No. Only IDs created afterwards follow the new format.',
    },
  ],
  related: ['employee-id-settings/detail', 'company/detail', 'company-location', 'company-department'],
})
