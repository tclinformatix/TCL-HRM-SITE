import { defineGuide } from '../../schema.js'

/**
 * Company Department Management — src/app/(admin)/business-company/company-department/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (CompanyDepartment).
 */
export default defineGuide({
  key: 'company-department',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Department Management',
  route: '/business-company/company-department',
  summary:
    'Departments are the teams and divisions of a company. Employees are placed in a department, and departments can sit under a parent department to show reporting structure. Add departments one at a time, many at once, or from a spreadsheet.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'The company needs at least one **Department Type** (see **Department Type Management**). If departments are tied to a place, add the **Location** first too.',
    },
    {
      title: 'Ways to add departments',
      body: '**Create Department** adds one. **Bulk Create** gives you a table to add several in one go. **Bulk Actions** has spreadsheet upload (Excel, CSV or JSON) and the history of past uploads. Upload files are checked row by row before anything is saved.',
    },
    {
      title: 'Putting employees in a department',
      body: '**Bulk Assign** moves many employees into one department at once. To place or remove a single employee, open the department.',
    },
  ],
  actions: [
    {
      anchor: 'company-department.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose departments are listed. Required: until one is chosen nothing is listed and the create and bulk buttons stay disabled.',
    },
    {
      anchor: 'company-department.filter.location',
      label: 'Location filter',
      does: 'Shows only departments at the chosen location.',
    },
    {
      anchor: 'company-department.filter.department_type',
      label: 'Department Type filter',
      does: 'Shows only departments of the chosen type.',
    },
    {
      anchor: 'company-department.filters.create',
      label: 'Create Department',
      does: 'Opens the form to add one department.',
      permission: 'create',
    },
    {
      anchor: 'company-department.bulk-create-button',
      label: 'Bulk Create',
      does: 'Opens a table where you fill in one row per department and save them together.',
      permission: 'create',
    },
    {
      anchor: 'company-department.bulk-assign-button',
      label: 'Bulk Assign',
      does: 'Opens a form to move many employees into one department.',
      permission: 'assign',
    },
    {
      anchor: 'company-department.filters.reset',
      label: 'Reset',
      does: 'Clears the Location and Department Type filters. It is greyed out while no filter is applied.',
    },
    {
      anchor: 'company-department.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with **Bulk Create**, **Bulk Assign**, **Bulk Actions** (upload and upload history) and **Feature Audit History**. **Feature Audit History** lists every change made to any department, by whom and when.',
    },
    {
      anchor: 'company-department.list.search',
      label: 'Search',
      does: 'Finds departments by name or code as you type.',
    },
    {
      anchor: 'company-department.list',
      label: 'Department list',
      does: 'One row per department of the chosen company. Click a row to open the department.',
    },
    {
      anchor: 'company-department.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'company-department.create.submit',
      label: 'Create Department (in the form)',
      does: 'Saves the department. It stays disabled until name, company and at least one department type are set.',
      permission: 'create',
    },
    {
      anchor: 'company-department.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'company-department.bulk-create.submit',
      label: 'Create N Departments (in Bulk Create)',
      does: 'Saves every row. It stays disabled while any row is missing a name or a department type.',
      permission: 'create',
    },
    {
      anchor: 'company-department.bulk-assign.submit',
      label: 'Assign N Employees (in Bulk Assign)',
      does: 'Moves the ticked employees into the chosen department. Employees keep their designation unless you pick a new one.',
      permission: 'assign',
    },
  ],
  fields: [
    {
      anchor: 'company-department.create.field.company',
      group: 'Create Department',
      label: 'Affiliated Company',
      required: true,
      meaning: 'The company the department belongs to. Changing it reloads the locations, parent departments and types below.',
    },
    {
      anchor: 'company-department.create.field.name',
      group: 'Create Department',
      label: 'Department Name',
      required: true,
      meaning: 'What the team is called.',
      format: 'Up to 100 characters.',
      example: 'Software Engineering',
    },
    {
      anchor: 'company-department.create.field.department_id_prefix',
      group: 'Create Department',
      label: 'Department ID Prefix',
      required: true,
      meaning: 'A number that identifies this department inside Employee IDs.',
      rules: 'Used when the Employee ID format includes the department.',
      example: '101',
    },
    {
      anchor: 'company-department.create.field.location',
      group: 'Create Department',
      label: 'Location',
      meaning: 'The location the department works from. Optional.',
    },
    {
      anchor: 'company-department.create.field.parent_department',
      group: 'Create Department',
      label: 'Parent Department',
      meaning: 'The department this one reports into, to show structure. Optional.',
    },
    {
      anchor: 'company-department.create.field.department_type',
      group: 'Create Department',
      label: 'Department Types',
      required: true,
      meaning: 'One or more categories for the department.',
      rules: 'Only the chosen company’s types are listed. Add more under **Department Type Management**.',
    },
    {
      anchor: 'company-department.create.field.description',
      group: 'Create Department',
      label: 'Description / Notes',
      meaning: 'What the department is responsible for. Optional.',
    },
    {
      anchor: 'company-department.bulk-create.field.company',
      group: 'Bulk Create',
      label: 'Target Company',
      required: true,
      meaning: 'The company every row is created in. Choose it before filling in rows.',
    },
    {
      anchor: 'company-department.bulk-assign.field.designation',
      group: 'Bulk Assign',
      label: 'New Designation (Optional)',
      meaning: 'Give every assigned employee this designation. Leave empty to keep their current one.',
    },
    {
      anchor: 'company-department.bulk-assign.field.employees',
      group: 'Bulk Assign',
      label: 'Select Active Employees',
      meaning: 'The employees to move. Search, tick the ones you want, or select all in the list.',
    },
  ],
  flows: [
    {
      id: 'create-department',
      title: 'Add a department',
      steps: [
        {
          anchor: 'company-department.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company the department is for.',
          result: 'Its departments are listed and the create buttons become available.',
        },
        {
          anchor: 'company-department.filters.create',
          title: 'Open the form',
          text: 'Click **Create Department**.',
          result: 'The **Create Department** form opens.',
          next: 'click',
        },
        {
          anchor: 'company-department.create.field.name',
          title: 'Name it',
          text: 'In **Department Name**, type the team’s name.',
          fill: 'Software Engineering',
        },
        {
          anchor: 'company-department.create.field.department_id_prefix',
          title: 'Set the ID prefix',
          text: 'In **Department ID Prefix**, type a number for this department.',
          fill: '101',
        },
        {
          anchor: 'company-department.create.field.department_type',
          title: 'Choose at least one type',
          text: 'In **Department Types**, tick the categories that apply.',
        },
        {
          anchor: 'company-department.create.submit',
          title: 'Save',
          text: 'Click **Create Department**.',
          result: 'The department is saved and appears in the list.',
        },
      ],
    },
    {
      id: 'bulk-create',
      title: 'Add several departments at once',
      steps: [
        {
          anchor: 'company-department.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**. The bulk buttons are inside it.',
          next: 'click',
        },
        {
          anchor: 'company-department.bulk-create-button',
          title: 'Open Bulk Create',
          text: 'Click **Bulk Create**.',
          result: 'A table opens with one row ready to fill in.',
          next: 'click',
        },
        {
          anchor: 'company-department.bulk-create.field.company',
          title: 'Confirm the company',
          text: 'Check **Target Company**. Every row is created in this company.',
        },
        {
          anchor: 'company-department.bulk-create.submit',
          title: 'Save all rows',
          text: 'Fill in name and department type on each row, then click the **Create** button at the bottom.',
          result: 'All departments are saved together.',
        },
      ],
    },
    {
      id: 'bulk-assign',
      title: 'Move many employees into a department',
      steps: [
        {
          anchor: 'company-department.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**. The bulk buttons are inside it.',
          next: 'click',
        },
        {
          anchor: 'company-department.bulk-assign-button',
          title: 'Open Bulk Assign',
          text: 'Click **Bulk Assign**.',
          result: 'The **Bulk Assign Employees** form opens.',
          next: 'click',
        },
        {
          anchor: 'company-department.bulk-assign.field.employees',
          title: 'Pick the employees',
          text: 'Search and tick the employees to move.',
        },
        {
          anchor: 'company-department.bulk-assign.submit',
          title: 'Assign',
          text: 'Click **Assign**.',
          result: 'The employees now belong to the department.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Company Department Management page', caption: 'Choose a company, then find and open its departments.' },
    { id: 'create', title: 'Create Department', open: ['company-department.filters.create'] },
    { id: 'bulk-create', title: 'Bulk Create Departments', open: ['company-department.filters.more', 'company-department.bulk-create-button'] },
    { id: 'bulk-assign', title: 'Bulk Assign Employees', open: ['company-department.filters.more', 'company-department.bulk-assign-button'], },
  ],
  mask: ['company-department.bulk-assign.field.employees'],
  faqs: [
    {
      q: 'Why can’t I create a department?',
      a: 'The company has no **Department Type** yet. Add one first.',
    },
    {
      q: 'Why can’t I delete a department?',
      a: 'It still has employees. Move or remove them first, then delete.',
    },
  ],
  related: ['company-department-type', 'company-department/detail', 'designation'],
})
