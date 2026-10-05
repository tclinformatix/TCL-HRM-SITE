import { defineGuide } from '../../schema.js'

/**
 * Employee Benefits — src/app/(admin)/employees/employee-benefits/ (menu key employee-allowances)
 */
export default defineGuide({
  key: 'employee-allowances',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Benefits',
  route: '/employees/employee-benefits',
  summary: 'Gives individual employees a benefit or allowance on top of their salary structure, such as a transport or phone allowance. Each one has an amount and the dates it applies.',
  audience: 'HR and payroll administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'The benefit types (for example Transport Allowance) are set up under **Salary Allowance Type** in Pay setup. The employee must already exist. The form uses the company chosen on the page and shows it greyed out; to add one for another company, change the page’s **Company** first.',
    },
    {
      title: 'Adding to many employees',
      body: '**Bulk Assign** gives one benefit to a batch of employees you tick, with one amount and start date. Its second tab, **Custom Line Items Table**, lets each line have its own employee, benefit, date and amount. Spreadsheet upload is under **More Actions**.',
    },
    {
      title: 'Amounts and dates',
      body: 'The amount is what this employee receives for the benefit. A benefit applies from **Effective From** until **Effective To**; leave the end empty for no end. Only active benefits within their dates are paid.',
    },
  ],
  actions: [
    {
      anchor: 'employee-allowances.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose records are listed. Until one is chosen, nothing is listed and the create buttons stay disabled.',
    },
    {
      anchor: 'employee-allowances.filter.type',
      label: 'Benefit Type filter',
      does: 'Shows only records of the chosen benefit type.',
    },
    {
      anchor: 'employee-allowances.filter.status',
      label: 'Status filter',
      does: 'Shows only **Active** or only **Inactive** records.',
    },
    {
      anchor: 'employee-allowances.filters.create',
      label: 'Create Benefit',
      does: 'Opens the form to add one for one employee.',
      permission: 'create',
    },
    {
      anchor: 'employee-allowances.bulk-assign-button',
      label: 'Bulk Assign',
      does: 'Opens a form to give the same benefit to many employees at once, or to fill in a table with one line each.',
      permission: 'create',
    },
    {
      anchor: 'employee-allowances.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-allowances.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with spreadsheet **Bulk Upload**, the **Upload History** and the **Model History** of every change.',
    },
    {
      anchor: 'employee-allowances.list.search',
      label: 'Search',
      does: 'Finds records by employee name or ID as you type.',
    },
    {
      anchor: 'employee-allowances.list',
      label: 'Employee benefits list',
      does: 'One row per assignment. Click a row to open it.',
    },
    {
      anchor: 'employee-allowances.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'employee-allowances.create.submit',
      label: 'Create Benefit (in the form)',
      does: 'Saves the benefit. Employee, benefit type, amount and Effective From must be filled in.',
      permission: 'create',
    },
    {
      anchor: 'employee-allowances.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'employee-allowances.bulk-create.tabs',
      label: 'Bulk Assign tabs',
      does: 'Switch between **Multi-Employee Batch Assign** and **Custom Line Items Table**.',
    },
    {
      anchor: 'employee-allowances.bulk-create.submit',
      label: 'Bulk Create (in Bulk Assign)',
      does: 'Saves every line. It stays disabled until each line is complete.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-allowances.create.field.employee',
      group: 'Create Benefit',
      label: 'Employee',
      required: true,
      meaning: 'The person who receives the benefit. Search by name or ID.',
    },
    {
      anchor: 'employee-allowances.create.field.benefit_allowance_type',
      group: 'Create Benefit',
      label: 'Benefit / Allowance Type',
      required: true,
      meaning: 'Which benefit this is. Only the company’s benefit types are listed.',
    },
    {
      anchor: 'employee-allowances.create.field.amount',
      group: 'Create Benefit',
      label: 'Amount',
      required: true,
      meaning: 'What this employee receives for the benefit.',
      rules: 'Must be more than 0.',
    },
    {
      anchor: 'employee-allowances.create.field.effective_from',
      group: 'Create Benefit',
      label: 'Effective From',
      required: true,
      meaning: 'The first day the benefit is paid.',
    },
    {
      anchor: 'employee-allowances.create.field.effective_to',
      group: 'Create Benefit',
      label: 'Effective To',
      meaning: 'The last day it is paid. Leave empty for no end date.',
      rules: 'Cannot be before Effective From.',
    },
    {
      anchor: 'employee-allowances.create.field.is_active',
      group: 'Create Benefit',
      label: 'Is Active',
      meaning: 'Switch off to keep the record without paying it.',
    },
    {
      anchor: 'employee-allowances.create.field.remarks',
      group: 'Create Benefit',
      label: 'Remarks',
      meaning: 'A note about the benefit. Optional.',
    },
    {
      anchor: 'employee-allowances.bulk-create.field.benefit_allowance_type',
      group: 'Bulk Assign',
      label: 'Benefit / Allowance Type',
      required: true,
      meaning: 'The benefit every ticked employee receives.',
    },
    {
      anchor: 'employee-allowances.bulk-create.field.effective_from',
      group: 'Bulk Assign',
      label: 'Effective From',
      required: true,
      meaning: 'The first day it is paid, for everyone ticked.',
    },
    {
      anchor: 'employee-allowances.bulk-create.field.amount_bdt',
      group: 'Bulk Assign',
      label: 'Amount (BDT)',
      required: true,
      meaning: 'The amount each ticked employee receives.',
    },
    {
      anchor: 'employee-allowances.bulk-create.field.employees',
      group: 'Bulk Assign',
      label: 'Select Target Employees',
      required: true,
      meaning: 'The active employees to give the benefit to. Search, then tick them.',
    },
  ],
  flows: [
    {
      id: 'add-benefit',
      title: 'Give an employee a benefit',
      steps: [
        {
          anchor: 'employee-allowances.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose where the employee works.',
        },
        {
          anchor: 'employee-allowances.filters.create',
          title: 'Open the form',
          text: 'Click **Create Benefit**.',
          next: 'click',
        },
        {
          anchor: 'employee-allowances.create.field.employee',
          title: 'Choose the employee',
          text: 'Search for the person in **Employee**.',
        },
        {
          anchor: 'employee-allowances.create.field.benefit_allowance_type',
          title: 'Choose the benefit',
          text: 'Pick the **Benefit / Allowance Type**.',
        },
        {
          anchor: 'employee-allowances.create.field.amount',
          title: 'Enter the amount',
          text: 'Type the **Amount** the employee receives.',
          fill: '3000',
        },
        {
          anchor: 'employee-allowances.create.field.effective_from',
          title: 'Set the start date',
          text: 'Pick the first day in **Effective From**.',
        },
        {
          anchor: 'employee-allowances.create.submit',
          title: 'Save',
          text: 'Click **Create Benefit**.',
          result: 'The benefit appears in the list and is paid from the start date.',
        },
      ],
    },
    {
      id: 'bulk-benefit',
      title: 'Give a benefit to many employees',
      steps: [
        {
          anchor: 'employee-allowances.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**. **Bulk Assign** is inside it.',
          next: 'click',
        },
        {
          anchor: 'employee-allowances.bulk-assign-button',
          title: 'Open Bulk Assign',
          text: 'Click **Bulk Assign**.',
          next: 'click',
        },
        {
          anchor: 'employee-allowances.bulk-create.field.benefit_allowance_type',
          title: 'Choose the benefit',
          text: 'Pick the benefit, start date and amount.',
        },
        {
          anchor: 'employee-allowances.bulk-create.field.employees',
          title: 'Tick the employees',
          text: 'Search and tick everyone who should receive it.',
        },
        {
          anchor: 'employee-allowances.bulk-create.submit',
          title: 'Save',
          text: 'Click **Bulk Create**.',
          result: 'One benefit is created for each ticked employee.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The Employee Benefits page',
      caption: 'Choose a company to see the benefits its employees receive.',
    },
    {
      id: 'create',
      title: 'Create Employee Benefit',
      open: ['employee-allowances.filters.create'],
    },
    {
      id: 'bulk',
      title: 'Bulk Assign Employee Benefits',
      open: ['employee-allowances.filters.more', 'employee-allowances.bulk-assign-button'],
    },
  ],
  mask: [
    'employee-allowances.list',
    'employee-allowances.create.field.employee',
    'employee-allowances.bulk-create.field.employees',
  ],
  faqs: [
    {
      q: 'Why can’t I add the benefit?',
      a: 'The company has no benefit type yet. Add one under **Salary Allowance Type**.',
    },
    {
      q: 'Is the benefit part of the salary structure?',
      a: 'No. A benefit here belongs to one employee. A structure’s own allowances apply to everyone on it.',
    },
  ],
  related: ['employee-allowances/detail', 'salary-allowance-type', 'employee-deductions'],
})
