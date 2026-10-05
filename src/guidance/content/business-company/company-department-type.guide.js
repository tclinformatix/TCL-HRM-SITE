import { defineGuide } from '../../schema.js'

/**
 * Department Types — src/app/(admin)/business-company/company-department-type/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (DepartmentType).
 */
export default defineGuide({
  key: 'company-department-type',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Department Type Management',
  route: '/business-company/company-department-type',
  summary:
    'A department type is a category of department, such as Engineering, Finance or HR & Admin. Departments are created under these categories, so set up the types before you add departments.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Create the **Company** first. Department types belong to one company.',
    },
    {
      title: 'Types come before departments',
      body: 'A department must be given at least one type when it is created, so this page is the step before **Departments**.',
    },
  ],
  actions: [
    {
      anchor: 'company-department-type.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose department types are listed. Required: nothing is listed and **Create Department Type** stays disabled until a company is chosen.',
    },
    {
      anchor: 'company-department-type.filters.create',
      label: 'Create Department Type',
      does: 'Opens the form to add a department type.',
      permission: 'create',
    },
    {
      anchor: 'company-department-type.filters.more',
      label: 'More Actions',
      does: 'Opens extra tools. **Feature Audit History** lists every change made to any department type, by whom and when.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'company-department-type.list.search',
      label: 'Search',
      does: 'Finds department types by name as you type.',
    },
    {
      anchor: 'company-department-type.list',
      label: 'Department Types',
      does: 'One row per type of the chosen company. The row menu has **Edit**, **Delete** and **Record Audit History**.',
    },
    {
      anchor: 'company-department-type.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'company-department-type.create.submit',
      label: 'Create Department Type (in the form)',
      does: 'Saves the department type.',
      permission: 'create',
    },
    {
      anchor: 'company-department-type.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'company-department-type.create.field.company',
      label: 'Affiliated Company',
      required: true,
      meaning: 'The company this department type belongs to.',
    },
    {
      anchor: 'company-department-type.create.field.department_type',
      label: 'Department Type',
      required: true,
      meaning: 'The name of the category.',
      format: 'Up to 50 characters.',
      example: 'Finance & Accounts',
    },
    {
      anchor: 'company-department-type.create.field.description',
      label: 'Description',
      meaning: 'A note on what departments of this type do. Optional.',
    },
  ],
  flows: [
    {
      id: 'create-type',
      title: 'Add a department type',
      steps: [
        {
          anchor: 'company-department-type.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company the type is for.',
          result: 'Its department types are listed and **Create Department Type** becomes available.',
        },
        {
          anchor: 'company-department-type.filters.create',
          title: 'Open the form',
          text: 'Click **Create Department Type**.',
          result: 'The **Create Department Type** form opens.',
          next: 'click',
        },
        {
          anchor: 'company-department-type.create.field.department_type',
          title: 'Name it',
          text: 'In **Department Type**, type the category name.',
          fill: 'Engineering',
        },
        {
          anchor: 'company-department-type.create.submit',
          title: 'Save',
          text: 'Click **Create Department Type**.',
          result: 'The type appears in the list and can be chosen when you create departments.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Department Type Management page', caption: 'Choose a company, then manage its department types.' },
    { id: 'create', title: 'Create Department Type', open: ['company-department-type.filters.create'] },
  ],
  faqs: [
    {
      q: 'Why is the list empty?',
      a: 'No company is chosen, or the company has no department types yet.',
    },
    {
      q: 'Why can’t I create a department?',
      a: 'The company needs at least one department type first. Add it here.',
    },
  ],
  related: ['company-department', 'company'],
})
