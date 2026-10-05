import { defineGuide } from '../../schema.js'

/**
 * Employee Deductions — src/app/(admin)/employees/employee-deductions/
 */
export default defineGuide({
  key: 'employee-deductions',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Deductions',
  route: '/employees/employee-deductions',
  summary: 'Takes a regular deduction from an individual employee’s pay, such as a provident fund or insurance contribution. Each one has an amount and the dates it applies.',
  audience: 'HR and payroll administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'The deduction types (for example Provident Fund) are set up under **Salary Deduction Type** in Pay setup. The employee must already exist. The form uses the company chosen on the page and shows it greyed out; to add one for another company, change the page’s **Company** first.',
    },
    {
      title: 'Adding to many employees',
      body: '**Bulk Assign** applies one deduction to a batch of employees you tick, or lets you fill in a table with one line per employee. Spreadsheet upload is under **More Actions**.',
    },
    {
      title: 'Amounts and dates',
      body: 'The amount is what is taken from this employee each pay run. A deduction applies from **Effective From** until **Effective To**; leave the end empty for no end. It cannot be more than the deduction type’s maximum, if one is set.',
    },
    {
      title: 'Loans and advances',
      body: 'Loan repayments and salary-advance recoveries are not entered here; they are deducted automatically when payroll is approved.',
    },
  ],
  actions: [
    {
      anchor: 'employee-deductions.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose records are listed. Until one is chosen, nothing is listed and the create buttons stay disabled.',
    },
    {
      anchor: 'employee-deductions.filter.type',
      label: 'Deduction Type filter',
      does: 'Shows only records of the chosen deduction type.',
    },
    {
      anchor: 'employee-deductions.filter.status',
      label: 'Status filter',
      does: 'Shows only **Active** or only **Inactive** records.',
    },
    {
      anchor: 'employee-deductions.filters.create',
      label: 'Create Deduction',
      does: 'Opens the form to add one for one employee.',
      permission: 'create',
    },
    {
      anchor: 'employee-deductions.bulk-assign-button',
      label: 'Bulk Assign',
      does: 'Opens a form to give the same deduction to many employees at once, or to fill in a table with one line each.',
      permission: 'create',
    },
    {
      anchor: 'employee-deductions.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-deductions.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with spreadsheet **Bulk Upload**, the **Upload History** and the **Model History** of every change.',
    },
    {
      anchor: 'employee-deductions.list.search',
      label: 'Search',
      does: 'Finds records by employee name or ID as you type.',
    },
    {
      anchor: 'employee-deductions.list',
      label: 'Employee deductions list',
      does: 'One row per assignment. Click a row to open it.',
    },
    {
      anchor: 'employee-deductions.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'employee-deductions.create.submit',
      label: 'Assign Deduction (in the form)',
      does: 'Saves the deduction. Employee, deduction type, amount and Effective From must be filled in.',
      permission: 'create',
    },
    {
      anchor: 'employee-deductions.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'employee-deductions.bulk-create.tabs',
      label: 'Bulk Assign tabs',
      does: 'Switch between assigning one deduction to a batch of employees and a table of custom lines.',
    },
    {
      anchor: 'employee-deductions.bulk-create.submit',
      label: 'Bulk Assign (in the form)',
      does: 'Saves every line. It stays disabled until each line is complete.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-deductions.create.field.employee',
      group: 'Assign Deduction',
      label: 'Employee',
      required: true,
      meaning: 'The person the deduction is taken from. Search by name or ID.',
    },
    {
      anchor: 'employee-deductions.create.field.deduction_type',
      group: 'Assign Deduction',
      label: 'Deduction Type',
      required: true,
      meaning: 'Which deduction this is. Only the company’s deduction types are listed.',
    },
    {
      anchor: 'employee-deductions.create.field.amount',
      group: 'Assign Deduction',
      label: 'Amount',
      required: true,
      meaning: 'What is taken from this employee.',
      rules: 'Must be more than 0, and not above the type’s maximum if it has one.',
    },
    {
      anchor: 'employee-deductions.create.field.effective_from',
      group: 'Assign Deduction',
      label: 'Effective From',
      required: true,
      meaning: 'The first day the deduction is taken.',
    },
    {
      anchor: 'employee-deductions.create.field.effective_to',
      group: 'Assign Deduction',
      label: 'Effective To',
      meaning: 'The last day it is taken. Leave empty for no end date.',
      rules: 'Cannot be before Effective From.',
    },
    {
      anchor: 'employee-deductions.create.field.is_active',
      group: 'Assign Deduction',
      label: 'Active Status',
      meaning: 'Switch off to keep the record without taking it.',
    },
    {
      anchor: 'employee-deductions.create.field.remarks',
      group: 'Assign Deduction',
      label: 'Remarks',
      meaning: 'A note about the deduction. Optional.',
    },
    {
      anchor: 'employee-deductions.bulk-create.field.amount',
      group: 'Bulk Assign',
      label: 'Amount',
      required: true,
      meaning: 'The amount taken from each ticked employee.',
    },
    {
      anchor: 'employee-deductions.bulk-create.field.employees',
      group: 'Bulk Assign',
      label: 'Select Target Employees',
      required: true,
      meaning: 'The active employees to apply the deduction to. Search, then tick them.',
    },
  ],
  flows: [
    {
      id: 'add-deduction',
      title: 'Add a deduction for an employee',
      steps: [
        {
          anchor: 'employee-deductions.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose where the employee works.',
        },
        {
          anchor: 'employee-deductions.filters.create',
          title: 'Open the form',
          text: 'Click **Create Deduction**.',
          next: 'click',
        },
        {
          anchor: 'employee-deductions.create.field.employee',
          title: 'Choose the employee',
          text: 'Search for the person in **Employee**.',
        },
        {
          anchor: 'employee-deductions.create.field.deduction_type',
          title: 'Choose the deduction',
          text: 'Pick the **Deduction Type**.',
        },
        {
          anchor: 'employee-deductions.create.field.amount',
          title: 'Enter the amount',
          text: 'Type the **Amount** to take.',
          fill: '500',
        },
        {
          anchor: 'employee-deductions.create.field.effective_from',
          title: 'Set the start date',
          text: 'Pick the first day in **Effective From**.',
        },
        {
          anchor: 'employee-deductions.create.submit',
          title: 'Save',
          text: 'Click **Assign Deduction**.',
          result: 'The deduction appears in the list and is taken from the start date.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The Employee Deductions page',
      caption: 'Choose a company to see the deductions taken from its employees.',
    },
    {
      id: 'create',
      title: 'Assign Employee Deduction',
      open: ['employee-deductions.filters.create'],
    },
    {
      id: 'bulk',
      title: 'Bulk Assign Employee Deductions',
      open: ['employee-deductions.filters.more', 'employee-deductions.bulk-assign-button'],
    },
  ],
  mask: [
    'employee-deductions.list',
    'employee-deductions.create.field.employee',
    'employee-deductions.bulk-create.field.employees',
  ],
  faqs: [
    {
      q: 'Why can’t I add the deduction?',
      a: 'The company has no deduction type yet. Add one under **Salary Deduction Type**.',
    },
    {
      q: 'Why was my amount rejected?',
      a: 'It is above the maximum set on the deduction type, or it is not more than 0.',
    },
  ],
  related: ['employee-deductions/detail', 'salary-deduction-type', 'employee-allowances'],
})
