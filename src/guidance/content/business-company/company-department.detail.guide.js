import { defineGuide } from '../../schema.js'

/**
 * Company Department detail — src/app/(admin)/business-company/company-department/[id]/page.jsx
 * Edit and assignment modals open only from this page, so they use this guide's prefix.
 */
export default defineGuide({
  key: 'company-department/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Department Details',
  entry: { row: 'company-department.list' },
  summary:
    'One department: its overview, the employees assigned to it, and its description. Assign or remove employees here, or edit and delete the department from the Actions menu.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Employees belong to one department',
      body: 'Assigning an employee moves them out of their previous department. Removing an employee leaves them with no department until you place them elsewhere.',
    },
    {
      title: 'Deleting',
      body: 'A department with employees cannot be deleted. Remove or reassign them first.',
    },
  ],
  actions: [
    {
      anchor: 'company-department/detail.header.actions',
      label: 'Actions',
      does: 'Opens the menu for this department: **Edit**, **Delete** and **Record Audit History**.',
    },
    {
      anchor: 'company-department/detail.overview',
      label: 'Department Overview',
      does: 'Name, generated code, ID prefix, company, location, parent department, number of employees and department types.',
    },
    {
      anchor: 'company-department/detail.employees',
      label: 'Assigned Employees',
      does: 'The employees in this department, with search (when there are more than five) and a Remove button per row. Tick rows to remove several together.',
    },
    {
      anchor: 'company-department/detail.assign-button',
      label: 'Assign Employee',
      does: 'Opens a form to place one employee in this department.',
      permission: 'assign',
    },
    {
      anchor: 'company-department/detail.bulk-assign-button',
      label: 'Bulk Assign',
      does: 'Opens a form to place many employees in this department at once.',
      permission: 'assign',
    },
    {
      anchor: 'company-department/detail.description',
      label: 'Description & Responsibilities',
      does: 'The notes entered for the department.',
    },
    {
      anchor: 'company-department/detail.assign.submit',
      label: 'Assign Employee (in the form)',
      does: 'Moves the chosen employee into this department.',
      permission: 'assign',
    },
    {
      anchor: 'company-department/detail.edit.submit',
      label: 'Save Changes (in the Edit form)',
      does: 'Saves your changes to the department.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'company-department/detail.assign.field.employee',
      group: 'Assign Employee',
      label: 'Select Employee',
      required: true,
      meaning: 'The employee to place in this department. Only employees of the same company are offered.',
    },
    {
      anchor: 'company-department/detail.assign.field.designation',
      group: 'Assign Employee',
      label: 'New Designation (Optional)',
      meaning: 'Change the employee’s designation at the same time. Leave empty to keep their current one.',
    },
    {
      anchor: 'company-department/detail.edit.field.name',
      group: 'Edit Department',
      label: 'Department Name',
      required: true,
      meaning: 'What the team is called. Up to 100 characters.',
    },
    {
      anchor: 'company-department/detail.edit.field.department_id_prefix',
      group: 'Edit Department',
      label: 'Department ID Prefix',
      required: true,
      meaning: 'The number this department contributes to new Employee IDs. Existing IDs are not renamed.',
    },
    {
      anchor: 'company-department/detail.edit.field.department_type',
      group: 'Edit Department',
      label: 'Department Types',
      required: true,
      meaning: 'One or more categories. At least one is required.',
    },
  ],
  flows: [
    {
      id: 'assign-employee',
      title: 'Assign an employee to this department',
      steps: [
        {
          anchor: 'company-department/detail.assign-button',
          title: 'Open the form',
          text: 'Click **Assign Employee**.',
          result: 'The **Assign Employee** form opens.',
          next: 'click',
        },
        {
          anchor: 'company-department/detail.assign.field.employee',
          title: 'Choose the employee',
          text: 'In **Select Employee**, search for and choose the person.',
        },
        {
          anchor: 'company-department/detail.assign.field.designation',
          title: 'Optional: new designation',
          text: 'Pick a designation if the move also changes their role.',
        },
        {
          anchor: 'company-department/detail.assign.submit',
          title: 'Assign',
          text: 'Click **Assign Employee**.',
          result: 'The employee appears in **Assigned Employees**.',
        },
      ],
    },
    {
      id: 'remove-employee',
      title: 'Remove an employee from this department',
      steps: [
        {
          anchor: 'company-department/detail.employees',
          title: 'Find the employee',
          text: 'In **Assigned Employees**, click the **Remove** button on their row, or tick several rows and click **Remove Selected**, then confirm.',
          result: 'The employee has no department until you assign another.',
        },
      ],
    },
  ],
  screens: [
    { id: 'detail', title: 'A department’s page' },
  ],
  mask: ['company-department/detail.employees', 'company-department/detail.assign.field.employee'],
  faqs: [
    {
      q: 'Why can’t I delete this department?',
      a: 'Employees are still assigned. Remove or reassign them first.',
    },
    {
      q: 'Why is the employee I want not listed?',
      a: 'Only employees of the same company are offered, and the list shows active employees.',
    },
  ],
  related: ['company-department', 'designation/detail'],
})
