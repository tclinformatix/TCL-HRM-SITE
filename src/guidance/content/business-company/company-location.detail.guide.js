import { defineGuide } from '../../schema.js'

/**
 * Company Location detail — src/app/(admin)/business-company/company-location/[id]/page.jsx
 * Edit modal anchors use this guide's prefix: the modal opens only from this page.
 * Delete effects checked against FK on_delete rules in TCL HRM API.
 */
export default defineGuide({
  key: 'company-location/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Location Details',
  entry: { row: 'company-location.list' },
  summary:
    'Everything about one location: its type, ID prefix, status, address and contact details. Edit, delete or review the change history from the Actions menu.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Before you delete',
      body: 'Deleting a location removes its holidays and clears the location from employees who were assigned to it. If you only want it out of use, edit it and turn **Active Location** off.',
    },
  ],
  actions: [
    {
      anchor: 'company-location/detail.header.actions',
      label: 'Actions',
      does: 'Opens the menu for this location: **Edit**, **Delete** and **Record Audit History**.',
    },
    {
      anchor: 'company-location/detail.overview',
      label: 'Location Overview',
      does: 'Name, generated location code, short name, type, Location ID Prefix, company, status and opening date.',
    },
    {
      anchor: 'company-location/detail.address',
      label: 'Address & Contact Information',
      does: 'Email, phone, country, city, state, postal code and the full address.',
    },
    {
      anchor: 'company-location/detail.audit',
      label: 'System & Audit Information',
      does: 'When the location was created and last updated.',
    },
    {
      anchor: 'company-location/detail.edit.tab.general',
      label: 'General Information tab',
      does: 'Company, name, short name, type, ID prefix, opening date and active status.',
    },
    {
      anchor: 'company-location/detail.edit.tab.address',
      label: 'Address & Contact tab',
      does: 'Country, city, address, phone and email.',
    },
    {
      anchor: 'company-location/detail.edit.submit',
      label: 'Save Changes (in the Edit form)',
      does: 'Saves your changes and sends them to ERP.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'company-location/detail.edit.field.name',
      group: 'General Information',
      label: 'Location Name',
      required: true,
      meaning: 'What people call the place. At least 2 characters.',
    },
    {
      anchor: 'company-location/detail.edit.field.location_id_prefix',
      group: 'General Information',
      label: 'Location ID Prefix',
      required: true,
      meaning: 'The number this location contributes to new Employee IDs.',
      rules: 'Existing Employee IDs are not renamed.',
    },
    {
      anchor: 'company-location/detail.edit.field.is_active',
      group: 'General Information',
      label: 'Active Location',
      meaning: 'Turn off for a location that has closed but must stay on record.',
    },
    {
      anchor: 'company-location/detail.edit.field.country',
      group: 'Address & Contact',
      label: 'Country',
      required: true,
      meaning: 'The country the location is in. Changing it clears the City.',
    },
  ],
  flows: [
    {
      id: 'edit-location',
      title: 'Edit a location',
      steps: [
        {
          anchor: 'company-location/detail.header.actions',
          title: 'Open the Actions menu',
          text: 'Click **Actions**, then **Edit**.',
          result: 'The **Edit Location** form opens with the current values.',
        },
        {
          anchor: 'company-location/detail.edit.tab.address',
          title: 'Go to the right tab',
          text: 'Open the tab that holds the field you want to change.',
          next: 'click',
        },
        {
          anchor: 'company-location/detail.edit.submit',
          title: 'Save',
          text: 'Click **Save Changes**.',
          result: 'The page shows the new details.',
        },
      ],
    },
    {
      id: 'delete-location',
      title: 'Delete a location',
      steps: [
        {
          anchor: 'company-location/detail.header.actions',
          title: 'Choose Delete',
          text: 'Click **Actions**, then **Delete**, and confirm.',
          result: 'The location and its holidays are removed, employees lose this location, and you return to the list.',
        },
      ],
    },
  ],
  screens: [{ id: 'detail', title: 'A location’s page' }],
  faqs: [
    {
      q: 'Should I delete a location that has closed?',
      a: 'Usually not. Turn **Active Location** off instead, so employee and project history keep their place.',
    },
  ],
  related: ['company-location', 'company/detail'],
})
