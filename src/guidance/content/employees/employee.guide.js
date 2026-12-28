import { defineGuide } from '../../schema.js'

/**
 * Employee List — src/app/(admin)/employees/employee-list/
 * Field meanings checked against ExportEmployeeReportModal.jsx and the list filters.
 */
export default defineGuide({
  key: 'employee',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee List',
  route: '/employees/employee-list',
  summary:
    'Every employee of a company in one searchable list. Filter by location, department, designation and status, open an employee to see everything about them, upload many employees from a spreadsheet, or export a report.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Active employees by default',
      body: 'The **Status** filter starts on **Active**, so people who have resigned, retired or been terminated are hidden. Change or clear the status to see them.',
    },
    {
      title: 'Adding people',
      body: '**Add Employee** opens the step-by-step form. For many people at once, use the spreadsheet upload under **More Actions**; uploads are checked row by row before anything is saved.',
    },
    {
      title: 'Reports',
      body: '**Export Report** downloads a summary or a custom set of columns for the chosen company, as PDF or Excel, depending on what you are allowed to export.',
    },
  ],
  actions: [
    {
      anchor: 'employee.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose employees are listed. Until one is chosen, nothing is listed and the buttons stay disabled.',
    },
    {
      anchor: 'employee.filter.location',
      label: 'Location filter',
      does: 'Shows only employees at the chosen location. It limits the Department list too.',
    },
    {
      anchor: 'employee.filter.department',
      label: 'Department filter',
      does: 'Shows only employees of the chosen department.',
    },
    {
      anchor: 'employee.filter.designation',
      label: 'Designation filter',
      does: 'Shows only employees with the chosen job title.',
    },
    {
      anchor: 'employee.filter.status',
      label: 'Status filter',
      does: 'Shows only employees with the chosen status. It starts on **Active**.',
    },
    {
      anchor: 'employee.filters.create',
      label: 'Add Employee',
      does: 'Opens the **Add Employee** form.',
      permission: 'create',
    },
    {
      anchor: 'employee.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with spreadsheet **Bulk Upload**, the **Upload History**, **Export Report** and the **Feature Audit History** of all employee changes.',
    },
    {
      anchor: 'employee.export-button',
      label: 'Export Report',
      does: 'Opens the export form. Only shown if you are allowed to export.',
      permission: 'export',
    },
    {
      anchor: 'employee.list.search',
      label: 'Search',
      does: 'Finds employees by ID, name, phone or department as you type.',
    },
    {
      anchor: 'employee.list',
      label: 'Employee list',
      does: 'One row per employee. Click a row to open the employee; the row menu has history and delete.',
    },
    {
      anchor: 'employee.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'employee.export.export-button',
      label: 'Export (in the form)',
      does: '**Export PDF** opens the report in a new tab; **Export Excel** downloads it.',
      permission: 'export',
    },
    {
      anchor: 'employee.export.cancel',
      label: 'Close',
      does: 'Closes the form without exporting.',
    },
  ],
  fields: [
    {
      anchor: 'employee.export.field.report_type',
      group: 'Export Report',
      label: 'Report Type',
      required: true,
      meaning: 'Which report to produce. **Employee Summary** is the standard one; the custom type lets you pick your own columns (up to 10).',
    },
    {
      anchor: 'employee.export.field.locations',
      group: 'Export Report',
      label: 'Locations',
      meaning: 'Only include employees at the ticked locations. Leave empty for all.',
    },
    {
      anchor: 'employee.export.field.departments',
      group: 'Export Report',
      label: 'Departments',
      meaning: 'Only include employees in the ticked departments. Leave empty for all.',
    },
    {
      anchor: 'employee.export.field.statuses',
      group: 'Export Report',
      label: 'Statuses',
      meaning: 'Only include employees with the ticked statuses. Leave empty for all, including inactive and resigned.',
    },
    {
      anchor: 'employee.export.field.hiring_start',
      group: 'Export Report',
      label: 'Hiring Start Date',
      meaning: 'Only include employees hired on or after this date. Optional.',
      rules: 'Cannot be after the end date.',
    },
    {
      anchor: 'employee.export.field.hiring_end',
      group: 'Export Report',
      label: 'Hiring End Date',
      meaning: 'Only include employees hired on or before this date. Optional.',
      rules: 'Cannot be before the start date.',
    },
  ],
  flows: [
    {
      id: 'find-employee',
      title: 'Find an employee',
      steps: [
        {
          anchor: 'employee.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company the person works for.',
          result: 'Its employees are listed.',
        },
        {
          anchor: 'employee.filter.status',
          title: 'Check the status',
          text: 'Leave **Status** on **Active**, or change it to find someone who has left.',
        },
        {
          anchor: 'employee.list.search',
          title: 'Search',
          text: 'Type the name, ID or phone number.',
          fill: 'Aminul',
        },
        {
          anchor: 'employee.list',
          title: 'Open the employee',
          text: 'Click the row.',
          result: 'The employee’s full profile opens.',
        },
      ],
    },
    {
      id: 'export-report',
      title: 'Export an employee report',
      steps: [
        {
          anchor: 'employee.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**. **Export Report** is inside it.',
          next: 'click',
        },
        {
          anchor: 'employee.export-button',
          title: 'Open the export form',
          text: 'Click **Export Report**.',
          next: 'click',
        },
        {
          anchor: 'employee.export.field.report_type',
          title: 'Choose the report',
          text: 'Pick a **Report Type**, then narrow it by location, department, status or hiring dates if you need to.',
        },
        {
          anchor: 'employee.export.export-button',
          title: 'Download',
          text: 'Click **Export** and choose **PDF** or **Excel**.',
          result: 'The file downloads.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Employee List page', caption: 'Choose a company, then filter and search its employees.' },
    { id: 'export', title: 'Export Employee Report', open: ['employee.filters.more', 'employee.export-button'] },
  ],
  mask: ['employee.list'],
  faqs: [
    {
      q: 'Where is the employee who left?',
      a: 'The **Status** filter starts on **Active**. Change it to **Resigned**, **Terminated** or **Retired**, or clear it.',
    },
    {
      q: 'Why can’t I see Export Report?',
      a: 'Your role is not allowed to export. Ask an administrator.',
    },
    {
      q: 'Why can’t I delete an employee?',
      a: 'Deleting is a separate permission, and the row menu shows it only if you have it.',
    },
  ],
  related: ['add-employee', 'employee/detail', 'employee-hierarchy'],
})
