import { defineGuide } from '../../schema.js'

/**
 * Employee Hierarchy — src/app/(admin)/employees/employee-hierarchy/
 */
export default defineGuide({
  key: 'employee-hierarchy',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Hierarchy',
  route: '/employees/employee-hierarchy',
  summary: 'Who reports to whom. Each reporting line links an employee to a manager. The page shows them as an org chart, as a list you can edit, and as a health check that finds gaps in the structure.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Three views',
      body: '**Org Chart** draws the structure. **Reporting Lines** is the editable list. **Analytics & Integrity** counts managers and spans, and lists problems to fix; it is only shown if you have analysis access.',
    },
    {
      title: 'Levels',
      body: 'An employee can have more than one manager. **Hierarchy Level** 1 is the direct line manager; higher levels escalate above them. The employee’s main manager is marked **Primary line manager**. Leave, loan and salary-advance approvals, and working-location transfers, go to the managers recorded here.',
    },
    {
      title: 'Reporting to no one',
      body: 'Leave **Reports To** empty for someone at the top of the structure.',
    },
  ],
  actions: [
    {
      anchor: 'employee-hierarchy.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose structure is shown. Until one is chosen, nothing is shown and the buttons stay disabled.',
    },
    {
      anchor: 'employee-hierarchy.filter.location',
      label: 'Location filter',
      does: 'Shows only people at the chosen location.',
    },
    {
      anchor: 'employee-hierarchy.filter.department',
      label: 'Department filter',
      does: 'Shows only people in the chosen department.',
    },
    {
      anchor: 'employee-hierarchy.filter.designation',
      label: 'Designation filter',
      does: 'Shows only people with the chosen job title.',
    },
    {
      anchor: 'employee-hierarchy.filter.employee',
      label: 'Employee filter',
      does: 'Focuses on one person and the people around them.',
    },
    {
      anchor: 'employee-hierarchy.filters.create',
      label: 'Add Reporting Line',
      does: 'Opens the form to give one employee a manager.',
      permission: 'create',
    },
    {
      anchor: 'employee-hierarchy.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-hierarchy.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with **Bulk Assign**, **Reassign Manager** (if you may update) and the **Model History** of every change.',
    },
    {
      anchor: 'employee-hierarchy.bulk-assign-button',
      label: 'Bulk Assign',
      does: 'Gives many employees the same manager in one go.',
      permission: 'update',
    },
    {
      anchor: 'employee-hierarchy.reassign-button',
      label: 'Reassign Manager',
      does: 'Moves all of one manager’s direct reports to another manager, for example when a manager leaves.',
      permission: 'update',
    },
    {
      anchor: 'employee-hierarchy.tabs',
      label: 'Views',
      does: 'Switch between **Org Chart**, **Reporting Lines** and **Analytics & Integrity**.',
    },
    {
      anchor: 'employee-hierarchy.graph',
      label: 'Org Chart',
      does: 'The structure as a chart. Click a person to focus on them; their profile can be opened from there.',
    },
    { anchor: 'employee-hierarchy.graph.refresh', label: 'Refresh', does: 'Reloads the chart.' },
    {
      anchor: 'employee-hierarchy.list.search',
      label: 'Search',
      does: 'Finds reporting lines by employee or manager name as you type.',
    },
    {
      anchor: 'employee-hierarchy.list',
      label: 'Reporting lines list',
      does: 'One row per line, with edit, history and delete in the row menu. Click a row to open the employee.',
    },
    {
      anchor: 'employee-hierarchy.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'employee-hierarchy.analytics',
      label: 'Analytics',
      does: 'Totals for reporting lines, managers, the widest span of control, depth, primary lines and people with no manager.',
    },
    {
      anchor: 'employee-hierarchy.integrity',
      label: 'Integrity checks',
      does: 'Lists problems in the structure: employees with no reporting line, lines managed by someone who has left, managers with no line of their own, duplicate active levels and employees recorded as their own manager. **Reassign** fixes the ones managed by a departed employee.',
    },
    {
      anchor: 'employee-hierarchy.line.submit',
      label: 'Create / Save Changes (in the form)',
      does: 'Saves the reporting line.',
      permission: 'create',
    },
    {
      anchor: 'employee-hierarchy.line.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'employee-hierarchy.bulk-assign.submit',
      label: 'Assign (in Bulk Assign)',
      does: 'Saves the manager for every employee you ticked. If any one is invalid, none is saved.',
      permission: 'update',
    },
    {
      anchor: 'employee-hierarchy.reassign.submit',
      label: 'Reassign (in Reassign Direct Reports)',
      does: 'Moves the direct reports to the new manager.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-hierarchy.line.field.employee',
      group: 'Reporting Line',
      label: 'Employee',
      required: true,
      meaning: 'The person who gets a manager.',
    },
    {
      anchor: 'employee-hierarchy.line.field.reports_to',
      group: 'Reporting Line',
      label: 'Reports To',
      meaning: 'The manager. Leave empty for a top-level employee.',
    },
    {
      anchor: 'employee-hierarchy.line.field.hierarchy_level',
      group: 'Reporting Line',
      label: 'Hierarchy Level',
      required: true,
      meaning: '1 is the direct line manager. Higher numbers escalate above them.',
      rules: 'A whole number from 1.',
    },
    {
      anchor: 'employee-hierarchy.line.field.effective_from',
      group: 'Reporting Line',
      label: 'Effective From',
      meaning: 'The first day this line applies. Optional.',
    },
    {
      anchor: 'employee-hierarchy.line.field.primary_line_manager',
      group: 'Reporting Line',
      label: 'Primary line manager and Active',
      meaning: 'Switch **Primary line manager** on for the employee’s main manager. Switch **Active** off to keep the line without using it.',
    },
    {
      anchor: 'employee-hierarchy.bulk-assign.field.manager',
      group: 'Bulk Assign',
      label: 'Manager',
      meaning: 'The manager every ticked employee will report to. Leave empty to remove the manager.',
    },
    {
      anchor: 'employee-hierarchy.bulk-assign.field.level',
      group: 'Bulk Assign',
      label: 'Level',
      required: true,
      meaning: 'The hierarchy level to set. Only that level is replaced; the employee’s other levels stay.',
    },
    {
      anchor: 'employee-hierarchy.bulk-assign.field.primary_line',
      group: 'Bulk Assign',
      label: 'Primary line',
      meaning: 'Marks the new line as each employee’s primary manager.',
    },
    {
      anchor: 'employee-hierarchy.bulk-assign.field.employees',
      group: 'Bulk Assign',
      label: 'Employees',
      required: true,
      meaning: 'The employees to assign. Search, then add them to the list.',
    },
    {
      anchor: 'employee-hierarchy.reassign.field.current_manager',
      group: 'Reassign Direct Reports',
      label: 'Current Manager',
      required: true,
      meaning: 'The manager whose direct reports move.',
    },
    {
      anchor: 'employee-hierarchy.reassign.field.new_manager',
      group: 'Reassign Direct Reports',
      label: 'New Manager',
      required: true,
      meaning: 'The manager who takes over. Only direct reports move; the people below them stay with their own managers.',
    },
    {
      anchor: 'employee-hierarchy.reassign.field.leave_unassigned',
      group: 'Reassign Direct Reports',
      label: 'Leave the reports with no manager for now',
      meaning: 'Moves the reports to no one, so you can assign them later.',
    },
  ],
  flows: [
    {
      id: 'add-line',
      title: 'Give an employee a manager',
      steps: [
        {
          anchor: 'employee-hierarchy.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company.',
        },
        {
          anchor: 'employee-hierarchy.filters.create',
          title: 'Open the form',
          text: 'Click **Add Reporting Line**.',
          next: 'click',
        },
        {
          anchor: 'employee-hierarchy.line.field.employee',
          title: 'Choose the employee',
          text: 'Search for the person in **Employee**.',
        },
        {
          anchor: 'employee-hierarchy.line.field.reports_to',
          title: 'Choose the manager',
          text: 'Pick the manager in **Reports To**.',
        },
        {
          anchor: 'employee-hierarchy.line.field.hierarchy_level',
          title: 'Set the level',
          text: 'Keep **Hierarchy Level** at 1 for the direct manager.',
          fill: '1',
        },
        {
          anchor: 'employee-hierarchy.line.submit',
          title: 'Save',
          text: 'Click **Create**.',
          result: 'The line appears in **Reporting Lines** and on the chart.',
        },
      ],
    },
    {
      id: 'manager-leaves',
      title: 'Hand over a departing manager’s team',
      steps: [
        {
          anchor: 'employee-hierarchy.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**.',
          next: 'click',
        },
        {
          anchor: 'employee-hierarchy.reassign-button',
          title: 'Open Reassign Manager',
          text: 'Click **Reassign Manager**.',
          next: 'click',
        },
        {
          anchor: 'employee-hierarchy.reassign.field.current_manager',
          title: 'Choose the departing manager',
          text: 'Pick the manager whose reports move.',
        },
        {
          anchor: 'employee-hierarchy.reassign.field.new_manager',
          title: 'Choose the new manager',
          text: 'Pick who takes over.',
        },
        {
          anchor: 'employee-hierarchy.reassign.submit',
          title: 'Reassign',
          text: 'Click **Reassign**.',
          result: 'The direct reports now report to the new manager.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'chart',
      title: 'The Employee Hierarchy page',
      caption: 'Org chart of the chosen company.',
    },
    {
      id: 'line',
      title: 'Add Reporting Line',
      open: ['employee-hierarchy.filters.create'],
    },
    {
      id: 'reassign',
      title: 'Reassign Direct Reports',
      open: ['employee-hierarchy.filters.more', 'employee-hierarchy.reassign-button'],
    },
  ],
  mask: [
    'employee-hierarchy.graph',
    'employee-hierarchy.list',
    'employee-hierarchy.integrity',
  ],
  faqs: [
    {
      q: 'Why can’t I choose this manager?',
      a: 'The manager must work in the same company, must not already be one of the employee’s managers or at the same level, and must not report to the employee, directly or through others (that would make a loop).',
    },
    {
      q: 'I can’t see Analytics & Integrity.',
      a: 'It needs analysis access. Ask an administrator.',
    },
    {
      q: 'Why can an employee have several managers?',
      a: 'Each **Hierarchy Level** is a step up the chain: level 1 is the direct manager, level 2 the next, and so on.',
    },
    {
      q: 'A manager left. What now?',
      a: 'Use **Reassign Manager** to move their direct reports to someone else. The integrity checks list lines still managed by a departed employee.',
    },
  ],
  related: ['employee', 'employee/detail'],
})
