import { defineGuide } from '../../schema.js'

/**
 * Employee Salary Structures — src/app/(admin)/employees/employee-salary-structures/
 * Rules checked against TCL HRM API service_payroll/models.py (EmployeeSalaryStructure).
 */
export default defineGuide({
  key: 'employee-salary-structures',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Salary Structures',
  route: '/employees/employee-salary-structures',
  summary:
    'Links each employee to the salary structure they are paid under. The structure supplies the base pay, allowances and deductions; here you can override the base salary or hourly rate for one person.',
  audience: 'HR and payroll administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'The structure itself is built under **Salary Structures** (Pay setup). The employee must already exist. Employees added with **Add Employee** are given a structure in the wizard, so they appear here already.',
    },
    {
      title: 'Changes need approval',
      body: 'Assigning, editing and deleting are sent to the “Employee Onboarding” signatories. Nothing changes here, or in payroll, until they approve. Follow it under **Onboarding Requests**.',
    },
    {
      title: 'One structure per employee',
      body: 'An employee can have only one salary structure assignment. To move someone to a different structure, open their assignment and change the structure, instead of adding a second one.',
    },
    {
      title: 'Overriding the pay',
      body: '**Custom Base Salary** pays this employee a different monthly amount from the structure, and **Custom Hourly Rate** a different hourly rate. Use one or the other, never both. Leave both empty to pay exactly what the structure says.',
    },
  ],
  actions: [
    {
      anchor: 'employee-salary-structures.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose assignments are listed. Until one is chosen the other filters and the assign button stay disabled.',
    },
    {
      anchor: 'employee-salary-structures.filter.employee',
      label: 'Employee filter',
      does: 'Shows only the chosen employee’s assignment.',
    },
    {
      anchor: 'employee-salary-structures.filter.salary_structure',
      label: 'Salary Structure filter',
      does: 'Shows only the employees paid under the chosen structure.',
    },
    {
      anchor: 'employee-salary-structures.filter.status',
      label: 'Status filter',
      does: 'Shows only **Active** or only **Inactive** assignments.',
    },
    {
      anchor: 'employee-salary-structures.filters.create',
      label: 'Assign Salary Structure',
      does: 'Opens the form that links an employee to a structure.',
      permission: 'create',
    },
    {
      anchor: 'employee-salary-structures.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-salary-structures.filters.more',
      label: 'More Actions',
      does: 'Opens the **Feature Audit History** (shown as **Model History**) of every change to any assignment.',
    },
    {
      anchor: 'employee-salary-structures.list.search',
      label: 'Search',
      does: 'Finds assignments by employee ID, employee name or structure name.',
    },
    {
      anchor: 'employee-salary-structures.list',
      label: 'Assignments list',
      does: 'One row per employee assignment. Click a row to open it.',
    },
    {
      anchor: 'employee-salary-structures.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'employee-salary-structures.create.submit',
      label: 'Assign Structure (in the form)',
      does: 'Sends the assignment for approval. Company, employee, salary structure and Effective From must be filled in.',
      permission: 'create',
    },
    {
      anchor: 'employee-salary-structures.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'employee-salary-structures.create.field.company',
      group: 'Assign Salary Structure',
      label: 'Company',
      required: true,
      meaning: 'The company the employee belongs to. Changing it reloads the employees and structures below.',
    },
    {
      anchor: 'employee-salary-structures.create.field.employee',
      group: 'Assign Salary Structure',
      label: 'Employee',
      required: true,
      meaning: 'The person being paid. Search by name or ID.',
      rules: 'An employee who already has an assignment cannot be given another.',
    },
    {
      anchor: 'employee-salary-structures.create.field.salary_structure',
      group: 'Assign Salary Structure',
      label: 'Salary Structure',
      required: true,
      meaning: 'The pay package: base pay plus its allowances and deductions.',
    },
    {
      anchor: 'employee-salary-structures.create.field.custom_base_salary',
      group: 'Assign Salary Structure',
      label: 'Custom Base Salary',
      meaning: 'Pays this employee this monthly base instead of the structure’s. Optional.',
      rules: 'Cannot be negative. Not together with Custom Hourly Rate.',
    },
    {
      anchor: 'employee-salary-structures.create.field.custom_hourly_rate',
      group: 'Assign Salary Structure',
      label: 'Custom Hourly Rate',
      meaning: 'Pays this employee this hourly rate instead of the structure’s. Optional.',
      rules: 'Cannot be negative. Not together with Custom Base Salary.',
    },
    {
      anchor: 'employee-salary-structures.create.field.effective_from',
      group: 'Assign Salary Structure',
      label: 'Effective From',
      required: true,
      meaning: 'The first day this structure applies.',
    },
    {
      anchor: 'employee-salary-structures.create.field.effective_to',
      group: 'Assign Salary Structure',
      label: 'Effective To',
      meaning: 'The last day it applies. Leave blank while it is current.',
      rules: 'Cannot be before Effective From.',
    },
    {
      anchor: 'employee-salary-structures.create.field.active_assignment',
      group: 'Assign Salary Structure',
      label: 'Active Assignment',
      meaning: 'Switch off to keep the record without paying under it.',
    },
    {
      anchor: 'employee-salary-structures.create.field.remarks',
      group: 'Assign Salary Structure',
      label: 'Remarks',
      meaning: 'A note about why this structure was chosen. Optional.',
    },
  ],
  flows: [
    {
      id: 'assign-structure',
      title: 'Assign a salary structure',
      steps: [
        {
          anchor: 'employee-salary-structures.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose where the employee works.',
        },
        {
          anchor: 'employee-salary-structures.filters.create',
          title: 'Open the form',
          text: 'Click **Assign Salary Structure**.',
          next: 'click',
        },
        {
          anchor: 'employee-salary-structures.create.field.employee',
          title: 'Choose the employee',
          text: 'Search for the person in **Employee**.',
        },
        {
          anchor: 'employee-salary-structures.create.field.salary_structure',
          title: 'Choose the structure',
          text: 'Pick the **Salary Structure** the person is paid under.',
        },
        {
          anchor: 'employee-salary-structures.create.field.effective_from',
          title: 'Set the start date',
          text: 'Pick the first day it applies in **Effective From**.',
        },
        {
          anchor: 'employee-salary-structures.create.submit',
          title: 'Send for approval',
          text: 'Click **Assign Structure**.',
          result: 'Once approved, the assignment appears in the list and payroll uses it from the start date.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Employee Salary Structures page', caption: 'Choose a company to see who is paid under which structure.' },
    { id: 'create', title: 'Assign Employee Salary Structure', open: ['employee-salary-structures.filters.create'] },
  ],
  mask: ['employee-salary-structures.list', 'employee-salary-structures.create.field.employee'],
  faqs: [
    {
      q: 'Why does it say the employee already has a structure?',
      a: 'Each employee has one assignment. Open it and change the structure instead of adding a new one.',
    },
    {
      q: 'Why can’t I save a custom salary?',
      a: 'Fill in either **Custom Base Salary** or **Custom Hourly Rate**, not both, and use a number that is not negative.',
    },
  ],
  related: ['add-employee', 'onboarding-requests', 'employee-salary-structures/detail', 'salary-structures'],
})
