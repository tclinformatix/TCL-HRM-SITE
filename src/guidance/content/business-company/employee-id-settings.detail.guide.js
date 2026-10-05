import { defineGuide } from '../../schema.js'

/**
 * Employee ID Settings detail — src/app/(admin)/business-company/employee-id-settings/[id]/page.jsx
 * The sandbox and diagnostics buttons are described, not clicked: each writes an audit entry.
 */
export default defineGuide({
  key: 'employee-id-settings/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Employee ID Settings Details',
  entry: { row: 'employee-id-settings.list' },
  summary:
    'The full configuration of one company’s Employee ID format, with a sandbox to try it on any location and diagnostics to check it against your real locations.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Nothing here creates an employee',
      body: 'Test Preview and Generate ID only show an ID. Generate ID shows the **next available** number and does not reserve it. Each use is recorded in the audit history.',
    },
  ],
  actions: [
    {
      anchor: 'employee-id-settings/detail.header.actions',
      label: 'Actions',
      does: 'Opens the menu for this setting: **Edit**, **Delete** and **Record Audit History**. The preview and generate tools are in the sandbox below.',
    },
    {
      anchor: 'employee-id-settings/detail.config',
      label: 'Configuration Specifications',
      does: 'Company and prefix, the format template, which prefixes are included, number length and padding, starting number, separator, case style, and whether existing IDs are analysed and duplicates allowed.',
    },
    {
      anchor: 'employee-id-settings/detail.sandbox',
      label: 'Live Interactive Sandbox & Generator',
      does: 'Try the format on a real location (and optionally a department) without creating anything.',
    },
    {
      anchor: 'employee-id-settings/detail.sandbox-location',
      label: 'Select Branch / Location',
      does: 'The location whose prefix is used in the sample ID. Required before the buttons work.',
    },
    {
      anchor: 'employee-id-settings/detail.sandbox-preview',
      label: 'Test Preview',
      does: 'Shows what an ID would look like for the chosen location.',
    },
    {
      anchor: 'employee-id-settings/detail.sandbox-generate',
      label: 'Generate ID',
      does: 'Shows the next available ID for the chosen location. Not reserved.',
    },
    {
      anchor: 'employee-id-settings/detail.diagnostics',
      label: 'Diagnostics & Synchronization Operations',
      does: 'Checks on the setting. **Validate Rules** tries the format on up to five of the company’s locations and reports which work. **Sync Sequence Counters** reads the existing employee IDs and reports how many combinations it found; it stores no counter, because the next number is always worked out from the IDs in use.',
    },
    {
      anchor: 'employee-id-settings/detail.validate',
      label: 'Validate Rules',
      does: 'Tries the format on up to five of the company’s locations and shows which work and which do not.',
    },
    {
      anchor: 'employee-id-settings/detail.edit.submit',
      label: 'Save Changes (in the Edit form)',
      does: 'Saves your changes. Only IDs created afterwards follow them.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-id-settings/detail.edit.field.prefixes',
      group: 'Edit Employee ID Settings',
      label: 'Prefix Segments to Include',
      meaning: 'Which parts the ID starts with: company, location, department.',
    },
    {
      anchor: 'employee-id-settings/detail.edit.field.id_format',
      group: 'Edit Employee ID Settings',
      label: 'ID Format Template',
      required: true,
      meaning: 'The pattern IDs follow. It must match the segments you ticked.',
    },
    {
      anchor: 'employee-id-settings/detail.edit.field.toggles',
      group: 'Edit Employee ID Settings',
      label: 'Analyze Existing IDs / Allow Duplicate IDs / Is Active',
      meaning: 'Continue after the highest number in use, allow repeated IDs (not recommended), and switch the setting on or off.',
      rules: 'Switching it off stops automatic ID creation for the company.',
    },
  ],
  flows: [
    {
      id: 'try-the-format',
      title: 'Try the format in the sandbox',
      steps: [
        {
          anchor: 'employee-id-settings/detail.sandbox-location',
          title: 'Choose a location',
          text: 'In **Select Branch / Location**, choose the location to test.',
        },
        {
          anchor: 'employee-id-settings/detail.sandbox-preview',
          title: 'Preview',
          text: 'Click **Test Preview**.',
          result: 'A sample ID appears. Nothing is saved or reserved.',
        },
        {
          anchor: 'employee-id-settings/detail.sandbox-generate',
          title: 'Optional: next available ID',
          text: 'Click **Generate ID** to see the next free number.',
          result: 'The ID is shown as **Next available**. It is only taken when an employee is saved with it.',
        },
      ],
    },
    {
      id: 'validate-rules',
      title: 'Check the setting against your locations',
      steps: [
        {
          anchor: 'employee-id-settings/detail.validate',
          title: 'Run the check',
          text: 'In **Diagnostics**, click **Validate Rules**.',
          result: 'Each of up to five locations is marked valid or shows why the format does not work there.',
        },
      ],
    },
  ],
  screens: [{ id: 'detail', title: 'An Employee ID setting’s page' }],
  faqs: [
    {
      q: 'The ID shown is not what the next employee got.',
      a: 'The number is not reserved. Another employee may have taken it, or the location or department differs.',
    },
  ],
  related: ['employee-id-settings', 'company-location/detail'],
})
