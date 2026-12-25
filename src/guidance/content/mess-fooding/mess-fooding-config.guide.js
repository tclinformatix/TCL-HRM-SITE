import { defineGuide } from '../../schema.js'

/**
 * Mess Fooding Config — src/app/(admin)/mess-fooding/mess-fooding-config/
 */
export default defineGuide({
  key: 'mess-fooding-config',
  version: 1,
  updated: '2026-12-01',
  module: 'Mess Fooding',
  title: 'Mess Fooding Config',
  route: '/mess-fooding/mess-fooding-config',
  summary:
    'Register company locations that operate a mess or canteen so monthly disbursements and employee meal collections can be tracked against them.',
  audience: 'HR, Admin, and Payroll administrators.',
  sections: [
    {
      title: 'One configuration per company location',
      body: 'Each company location can have a single **Mess Fooding Config** entry. Once registered, that location becomes available when opening monthly **Mess Fooding Management** headers.',
    },
    {
      title: 'Audit trail and updates',
      body: 'Use row actions to reassign a location, inspect record-level change history, or remove an unused configuration. Company locations already tied to active headers should be kept intact for payroll traceability.',
    },
  ],
  actions: [
    {
      anchor: 'mess-fooding-config.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose mess fooding locations are shown.',
    },
    {
      anchor: 'mess-fooding-config.filters.location',
      label: 'Location filter',
      does: 'Narrows the table to a specific company location.',
    },
    {
      anchor: 'mess-fooding-config.filters.create',
      label: 'Create Mess Fooding Configuration',
      does: 'Opens the form to enable mess fooding tracking for a company location.',
      permission: 'create',
    },
    {
      anchor: 'mess-fooding-config.filters.reset',
      label: 'Reset',
      does: 'Clears active location and search filters.',
    },
    {
      anchor: 'mess-fooding-config.list',
      label: 'Mess fooding configurations list',
      does: 'Lists every enabled company and location pair with Edit, Audit History, and Delete row actions.',
    },
    {
      anchor: 'mess-fooding-config.list.search',
      label: 'Search',
      does: 'Searches configurations by location name.',
    },
    {
      anchor: 'mess-fooding-config.create.submit',
      label: 'Create Config',
      does: 'Validates and registers the selected company location for mess fooding.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-mess-fooding-config',
      title: 'Enable mess fooding for a location',
      steps: [
        {
          anchor: 'mess-fooding-config.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'mess-fooding-config.create.submit',
          title: 'Select company and location',
          text: 'Pick the **Company** and **Location**, then click **Create Config**.',
          result: 'The location is registered and can now be selected when creating monthly Mess Fooding Management headers.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Mess Fooding Config',
      caption: 'Manage the company locations enabled for mess fooding disbursements and collections.',
    },
    {
      id: 'create',
      title: 'Create Mess Fooding Config',
      open: ['mess-fooding-config.filters.create'],
    },
  ],
  related: ['mess-fooding-management', 'company-location'],
})
