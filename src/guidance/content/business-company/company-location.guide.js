import { defineGuide } from '../../schema.js'

/**
 * Company Location Management — src/app/(admin)/business-company/company-location/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (CompanyLocation).
 */
export default defineGuide({
  key: 'company-location',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Location Management',
  route: '/business-company/company-location',
  summary:
    'A location is a physical place a company works from: head office, branch, factory, warehouse, project site. Employees are assigned to locations, and the Location ID Prefix helps build Employee IDs. Locations are also sent to ERP, where projects, cost centres and assets use them.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Pick a company first',
      body: 'The list and the **Create Location** button work on one company at a time. Choose the **Company** filter before anything else.',
    },
    {
      title: 'Why the prefix matters',
      body: 'The **Location ID Prefix** is the number that location contributes to Employee IDs. Set it before you add employees, and keep it unique per location in a company.',
    },
    {
      title: 'Reaches ERP',
      body: 'A new or changed location is sent to ERP automatically. Non-administrators also need the location in their role scope before they see it.',
    },
  ],
  actions: [
    {
      anchor: 'company-location.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose locations are listed. Required: nothing is listed and **Create Location** stays disabled until a company is chosen.',
    },
    {
      anchor: 'company-location.filter.location_type',
      label: 'Location Type filter',
      does: 'Shows only locations of the chosen type, such as Branch Office or Warehouse.',
    },
    {
      anchor: 'company-location.filters.create',
      label: 'Create Location',
      does: 'Opens the form to add a location. When you save, Nexora opens the new location’s page.',
      permission: 'create',
    },
    {
      anchor: 'company-location.filters.reset',
      label: 'Reset',
      does: 'Clears the Location Type filter. It is greyed out while no filter is applied.',
    },
    {
      anchor: 'company-location.filters.more',
      label: 'More Actions',
      does: 'Opens extra tools. **Feature Audit History** lists every change made to any location, by whom and when.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'company-location.list.search',
      label: 'Search',
      does: 'Finds locations by name, location code, short name, type, city or country as you type.',
    },
    {
      anchor: 'company-location.list',
      label: 'Company Locations',
      does: 'One row per location of the chosen company. Click a row to open the location.',
    },
    {
      anchor: 'company-location.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'company-location.create.tab.general',
      label: 'General Information tab',
      does: 'Company, name, short name, type, ID prefix, opening date and whether the location is active.',
    },
    {
      anchor: 'company-location.create.tab.address',
      label: 'Address & Contact tab',
      does: 'Country, city, address, phone and email.',
    },
    {
      anchor: 'company-location.create.submit',
      label: 'Create Location (in the form)',
      does: 'Checks the form and saves the location. Required fields that are missing are marked.',
      permission: 'create',
    },
    {
      anchor: 'company-location.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'company-location.create.field.company',
      group: 'General Information',
      label: 'Affiliated Company',
      required: true,
      meaning: 'The company this location belongs to.',
    },
    {
      anchor: 'company-location.create.field.name',
      group: 'General Information',
      label: 'Location Name',
      required: true,
      meaning: 'What people call the place.',
      format: 'At least 2 characters.',
      example: 'Corporate Headquarters',
    },
    {
      anchor: 'company-location.create.field.short_name',
      group: 'General Information',
      label: 'Short Name',
      meaning: 'A short label for tight spaces.',
      format: 'Up to 10 characters.',
      example: 'HQ',
    },
    {
      anchor: 'company-location.create.field.location_type',
      group: 'General Information',
      label: 'Location Type',
      required: true,
      meaning: 'What kind of place it is: Site, Project, Head Office, Regional Office, Headquarters, Branch Office, Factory/Manufacturing, Warehouse, Retail Location or Other.',
    },
    {
      anchor: 'company-location.create.field.location_id_prefix',
      group: 'General Information',
      label: 'Location ID Prefix',
      required: true,
      meaning: 'A number that identifies this location inside Employee IDs.',
      format: 'A whole number, 1 or more.',
      rules: 'Used when the Employee ID format includes the location. Pick a number that no other location of the company uses.',
      example: '101',
    },
    {
      anchor: 'company-location.create.field.opening_date',
      group: 'General Information',
      label: 'Opening Date',
      meaning: 'The date the location started operating.',
    },
    {
      anchor: 'company-location.create.field.is_active',
      group: 'General Information',
      label: 'Active Location',
      meaning: 'Turn off for a location that has closed but must stay on record.',
    },
    {
      anchor: 'company-location.create.field.country',
      group: 'Address & Contact',
      label: 'Country',
      required: true,
      meaning: 'The country the location is in.',
      rules: 'Changing the country clears the City.',
    },
    {
      anchor: 'company-location.create.field.city',
      group: 'Address & Contact',
      label: 'City',
      required: true,
      meaning: 'The city the location is in.',
      rules: 'Pick from the list for the chosen country, or choose to type it manually.',
    },
    {
      anchor: 'company-location.create.field.address_line1',
      group: 'Address & Contact',
      label: 'Address Line 1',
      required: true,
      meaning: 'Street address: building, street, floor.',
    },
    {
      anchor: 'company-location.create.field.address_line2',
      group: 'Address & Contact',
      label: 'Address Line 2',
      meaning: 'Extra address detail. Optional.',
    },
    {
      anchor: 'company-location.create.field.state_province',
      group: 'Address & Contact',
      label: 'State / Province',
      meaning: 'State, province or division. Optional.',
    },
    {
      anchor: 'company-location.create.field.postal_code',
      group: 'Address & Contact',
      label: 'Postal Code',
      meaning: 'Postal or ZIP code. Optional.',
    },
    {
      anchor: 'company-location.create.field.phone',
      group: 'Address & Contact',
      label: 'Phone Number',
      meaning: 'The location’s phone number, with country code. Optional.',
      example: '+880 1700-000000',
      rules: 'Must look like a phone number.',
    },
    {
      anchor: 'company-location.create.field.email',
      group: 'Address & Contact',
      label: 'Email Address',
      meaning: 'The location’s contact email. Optional.',
      rules: 'Must be a valid email address.',
    },
  ],
  flows: [
    {
      id: 'create-location',
      title: 'Add a location',
      summary: 'Required: company, name, type, ID prefix, country, city and Address Line 1.',
      steps: [
        {
          anchor: 'company-location.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company the location belongs to.',
          result: 'The company’s locations are listed and **Create Location** becomes available.',
        },
        {
          anchor: 'company-location.filters.create',
          title: 'Open the form',
          text: 'Click **Create Location**.',
          result: 'The **Create Location** form opens on the **General Information** tab.',
          next: 'click',
        },
        {
          anchor: 'company-location.create.field.name',
          title: 'Name it',
          text: 'In **Location Name**, type what people call the place.',
          fill: 'Demo Head Office',
        },
        {
          anchor: 'company-location.create.field.location_id_prefix',
          title: 'Set the ID prefix',
          text: 'In **Location ID Prefix**, type a number no other location of this company uses.',
          fill: '101',
        },
        {
          anchor: 'company-location.create.tab.address',
          title: 'Add the address',
          text: 'Open the **Address & Contact** tab and fill in country, city and Address Line 1.',
          next: 'click',
        },
        {
          anchor: 'company-location.create.submit',
          title: 'Save',
          text: 'Click **Create Location**.',
          result: 'The location is saved, sent to ERP, and its page opens.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Company Location Management page', caption: 'Choose a company, then find and open its locations.' },
    { id: 'create-general', title: 'Create Location — General Information', open: ['company-location.filters.create'] },
    { id: 'create-address', title: 'Create Location — Address & Contact', open: ['company-location.filters.create', 'company-location.create.tab.address'] },
  ],
  faqs: [
    {
      q: 'Why is the list empty?',
      a: 'No company is chosen, or the chosen company has no locations yet. Pick a **Company** first.',
    },
    {
      q: 'Why is Create Location greyed out?',
      a: 'You have not chosen a **Company** in the filter.',
    },
  ],
  related: ['company', 'company-location/detail', 'company-department', 'employee-id-settings'],
})
