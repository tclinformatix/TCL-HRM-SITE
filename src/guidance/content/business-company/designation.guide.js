import { defineGuide } from '../../schema.js'

/**
 * Designation Management — src/app/(admin)/business-company/designation/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (Designation).
 */
export default defineGuide({
  key: 'designation',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Designation Management',
  route: '/business-company/designation',
  summary:
    'A designation is a job title, such as Senior Engineer or Accounts Manager. Employees hold one designation, and its hierarchy weight shows how senior the role is. Designations belong to a company, not to a department.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Create the **Company** first. A designation can be used by employees in any department of its company.',
    },
    {
      title: 'Ways to add designations',
      body: '**Create Designation** adds one. **Bulk Create** gives you a table for several at once. **Bulk Actions** has spreadsheet upload (Excel, CSV or JSON) and the history of past uploads. Upload files are checked row by row before anything is saved.',
    },
    {
      title: 'Giving employees a designation',
      body: '**Bulk Assign** gives many employees the same designation. To change one employee, open the designation and assign from there.',
    },
  ],
  actions: [
    {
      anchor: 'designation.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose designations are listed. Required: until one is chosen nothing is listed and the create and bulk buttons stay disabled.',
    },
    {
      anchor: 'designation.filter.department',
      label: 'Department filter',
      does: 'Shows only designations held by employees of the chosen department. Designations themselves are not tied to a department.',
    },
    {
      anchor: 'designation.filter.is_management',
      label: 'Management Role filter',
      does: 'Shows only designations marked as management roles, or only those that are not.',
    },
    {
      anchor: 'designation.filter.is_executive',
      label: 'Executive Role filter',
      does: 'Shows only designations marked as executive roles, or only those that are not.',
    },
    {
      anchor: 'designation.filters.create',
      label: 'Create Designation',
      does: 'Opens the form to add one designation.',
      permission: 'create',
    },
    {
      anchor: 'designation.bulk-create-button',
      label: 'Bulk Create',
      does: 'Opens a table where you fill in one row per designation and save them together.',
      permission: 'create',
    },
    {
      anchor: 'designation.bulk-assign-button',
      label: 'Bulk Assign',
      does: 'Opens a form to give many employees one designation.',
      permission: 'assign',
    },
    {
      anchor: 'designation.filters.reset',
      label: 'Reset',
      does: 'Clears the Department, Management and Executive filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'designation.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with **Bulk Create**, **Bulk Assign**, **Bulk Actions** (upload and upload history) and **Feature Audit History**. **Feature Audit History** lists every change made to any designation, by whom and when.',
    },
    {
      anchor: 'designation.list.search',
      label: 'Search',
      does: 'Finds designations by title or code as you type.',
    },
    {
      anchor: 'designation.list',
      label: 'Designation list',
      does: 'One row per designation of the chosen company. Click a row to open it.',
    },
    {
      anchor: 'designation.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'designation.create.submit',
      label: 'Create Designation (in the form)',
      does: 'Saves the designation. It stays disabled until a company and a title are set.',
      permission: 'create',
    },
    {
      anchor: 'designation.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'designation.bulk-create.submit',
      label: 'Create N Designations (in Bulk Create)',
      does: 'Saves every row.',
      permission: 'create',
    },
    {
      anchor: 'designation.bulk-assign.submit',
      label: 'Assign N Employees (in Bulk Assign)',
      does: 'Gives the ticked employees the chosen designation.',
      permission: 'assign',
    },
  ],
  fields: [
    {
      anchor: 'designation.create.field.company',
      group: 'Create Designation',
      label: 'Company',
      required: true,
      meaning: 'The company the designation belongs to.',
    },
    {
      anchor: 'designation.create.field.title',
      group: 'Create Designation',
      label: 'Designation Title',
      required: true,
      meaning: 'The job title.',
      format: 'Up to 100 characters.',
      example: 'Senior Software Engineer',
    },
    {
      anchor: 'designation.create.field.designation_weight',
      group: 'Create Designation',
      label: 'Hierarchy Weight',
      meaning: 'How senior the role is. A higher number means a more senior role.',
      format: 'A whole number, 0 or more. Default 0.',
      example: 'Lead = 10, Mid = 4, Junior = 1',
    },
    {
      anchor: 'designation.create.field.roles',
      group: 'Create Designation',
      label: 'Management Role / Executive Role',
      meaning: 'Tick **Management Role** for people-managing positions and **Executive Role** for the leadership tier. Both can be left off.',
    },
    {
      anchor: 'designation.create.field.description',
      group: 'Create Designation',
      label: 'Description / Job Responsibilities',
      meaning: 'What the role does and what it requires. Optional.',
    },
    {
      anchor: 'designation.bulk-create.field.company',
      group: 'Bulk Create',
      label: 'Company',
      required: true,
      meaning: 'The company every row is created in.',
    },
    {
      anchor: 'designation.bulk-assign.field.department',
      group: 'Bulk Assign',
      label: 'Department (Optional)',
      meaning: 'Also move the employees into this department. Leave empty to keep their current department.',
    },
    {
      anchor: 'designation.bulk-assign.field.employees',
      group: 'Bulk Assign',
      label: 'Select Active Employees',
      meaning: 'The employees who receive the designation. Search and tick them.',
    },
  ],
  flows: [
    {
      id: 'create-designation',
      title: 'Add a designation',
      steps: [
        {
          anchor: 'designation.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company the designation is for.',
          result: 'Its designations are listed and the create buttons become available.',
        },
        {
          anchor: 'designation.filters.create',
          title: 'Open the form',
          text: 'Click **Create Designation**.',
          result: 'The **Create Company Designation** form opens.',
          next: 'click',
        },
        {
          anchor: 'designation.create.field.title',
          title: 'Name it',
          text: 'In **Designation Title**, type the job title.',
          fill: 'Senior Software Engineer',
        },
        {
          anchor: 'designation.create.field.designation_weight',
          title: 'Set the seniority',
          text: 'In **Hierarchy Weight**, type a number. Higher means more senior.',
          fill: '6',
        },
        {
          anchor: 'designation.create.submit',
          title: 'Save',
          text: 'Click **Create Designation**.',
          result: 'The designation appears in the list.',
        },
      ],
    },
    {
      id: 'bulk-assign',
      title: 'Give many employees a designation',
      steps: [
        {
          anchor: 'designation.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**. The bulk buttons are inside it.',
          next: 'click',
        },
        {
          anchor: 'designation.bulk-assign-button',
          title: 'Open Bulk Assign',
          text: 'Click **Bulk Assign**.',
          result: 'The **Bulk Assign Employees** form opens.',
          next: 'click',
        },
        {
          anchor: 'designation.bulk-assign.field.employees',
          title: 'Pick the employees',
          text: 'Choose the target designation, then search and tick the employees.',
        },
        {
          anchor: 'designation.bulk-assign.submit',
          title: 'Assign',
          text: 'Click **Assign**.',
          result: 'The employees now hold the designation.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Designation Management page', caption: 'Choose a company, then find and open its designations.' },
    { id: 'create', title: 'Create Designation', open: ['designation.filters.create'] },
    { id: 'bulk-create', title: 'Bulk Create Designations', open: ['designation.filters.more', 'designation.bulk-create-button'] },
    { id: 'bulk-assign', title: 'Bulk Assign Employees', open: ['designation.filters.more', 'designation.bulk-assign-button'] },
  ],
  mask: ['designation.bulk-assign.field.employees'],
  faqs: [
    {
      q: 'Why can’t I delete a designation?',
      a: 'Employees still hold it. Give them another designation first.',
    },
    {
      q: 'Does the weight change what a person can do?',
      a: 'No. It only records and sorts seniority. Permissions come from roles.',
    },
  ],
  related: ['designation/detail', 'company-department'],
})
