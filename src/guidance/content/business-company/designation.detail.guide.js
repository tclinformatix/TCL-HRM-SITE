import { defineGuide } from '../../schema.js'

/**
 * Designation detail — src/app/(admin)/business-company/designation/[id]/page.jsx
 * Edit and assignment modals open only from this page, so they use this guide's prefix.
 */
export default defineGuide({
  key: 'designation/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Designation Details',
  entry: { row: 'designation.list' },
  summary:
    'One designation: its overview, the employees who hold it and its description. Assign or remove employees here, or edit and delete the designation from the Actions menu.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Deleting',
      body: 'A designation that employees still hold cannot be deleted. Give them another designation first.',
    },
  ],
  actions: [
    {
      anchor: 'designation/detail.header.actions',
      label: 'Actions',
      does: 'Opens the menu for this designation: **Edit**, **Delete** and **Record Audit History**.',
    },
    {
      anchor: 'designation/detail.overview',
      label: 'Designation Overview',
      does: 'Title, generated code, company, hierarchy weight, management and executive levels, and the number of employees.',
    },
    {
      anchor: 'designation/detail.employees',
      label: 'Assigned Employees',
      does: 'The employees who hold this designation, with a Remove button per row.',
    },
    {
      anchor: 'designation/detail.assign-button',
      label: 'Assign Employee',
      does: 'Opens a form to give one employee this designation.',
      permission: 'assign',
    },
    {
      anchor: 'designation/detail.bulk-assign-button',
      label: 'Bulk Assign',
      does: 'Opens a form to give many employees this designation.',
      permission: 'assign',
    },
    {
      anchor: 'designation/detail.description',
      label: 'Description & Role Responsibilities',
      does: 'The notes entered for the role.',
    },
    {
      anchor: 'designation/detail.assign.submit',
      label: 'Assign Employee (in the form)',
      does: 'Gives the chosen employee this designation.',
      permission: 'assign',
    },
    {
      anchor: 'designation/detail.edit.submit',
      label: 'Save Changes (in the Edit form)',
      does: 'Saves your changes to the designation.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'designation/detail.assign.field.employee',
      group: 'Assign Employee',
      label: 'Select Employee',
      required: true,
      meaning: 'The employee who receives the designation. Only employees of the same company are offered.',
    },
    {
      anchor: 'designation/detail.assign.field.department',
      group: 'Assign Employee',
      label: 'Department (Optional)',
      meaning: 'Also move the employee to this department. Leave empty to keep their current one.',
    },
    {
      anchor: 'designation/detail.edit.field.title',
      group: 'Edit Designation',
      label: 'Designation Title',
      required: true,
      meaning: 'The job title. Up to 100 characters.',
    },
    {
      anchor: 'designation/detail.edit.field.designation_weight',
      group: 'Edit Designation',
      label: 'Hierarchy Weight',
      meaning: 'How senior the role is. A higher number means more senior.',
    },
    {
      anchor: 'designation/detail.edit.field.roles',
      group: 'Edit Designation',
      label: 'Management Role / Executive Role',
      meaning: 'Tick the levels that apply to the role.',
    },
  ],
  flows: [
    {
      id: 'assign-employee',
      title: 'Give an employee this designation',
      steps: [
        {
          anchor: 'designation/detail.assign-button',
          title: 'Open the form',
          text: 'Click **Assign Employee**.',
          result: 'The **Assign Employee** form opens.',
          next: 'click',
        },
        {
          anchor: 'designation/detail.assign.field.employee',
          title: 'Choose the employee',
          text: 'In **Select Employee**, search for and choose the person.',
        },
        {
          anchor: 'designation/detail.assign.submit',
          title: 'Assign',
          text: 'Click **Assign Employee**.',
          result: 'The employee appears in **Assigned Employees**.',
        },
      ],
    },
  ],
  screens: [
    { id: 'detail', title: 'A designation’s page' },
  ],
  mask: ['designation/detail.employees', 'designation/detail.assign.field.employee'],
  faqs: [
    {
      q: 'Why can’t I delete this designation?',
      a: 'Employees still hold it. Give them another designation first.',
    },
  ],
  related: ['designation', 'company-department/detail'],
})
