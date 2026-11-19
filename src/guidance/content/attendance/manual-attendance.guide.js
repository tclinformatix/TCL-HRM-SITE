import { defineGuide } from '../../schema.js'

/**
 * Manual Attendance — src/app/(admin)/attendance/manual-attendance/
 */
export default defineGuide({
  key: 'manual-attendance',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Manual Attendance',
  route: '/attendance/manual-attendance',
  summary: 'Records or corrects an employee’s attendance by hand for days the devices could not capture, such as a forgotten punch, a field day or a leave day. It lists every active employee of a company for one date, and you can edit a row, update many employees at once, or upload a spreadsheet.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'The company needs **Attendance Settings**. Choose the company and the date first; the list shows every active employee, with the record if one exists. An employee with no record shows **Absent**, or **Holiday** on a holiday.',
    },
    {
      title: 'Editing one employee',
      body: 'Click a row, or the edit button in it, to edit the status, times, locations and remarks in place, then **Save**. Saving creates the record if there was none. You need the create permission to add a record and the update permission to change one.',
    },
    {
      title: 'What cannot be entered',
      body: 'Attendance cannot be entered for a future date. A locked day cannot be added to or changed; unlock it on **Attendance Records** first. Check-out must be after check-in.',
    },
    {
      title: 'Statuses and times',
      body: 'Times are required for **Present**, **Late**, **Half Day** and **Exchanged Leave**, and are cleared for **Absent**, **Holiday** and **On Leave**. **Half Day** is only ever set by hand; attendance never chooses it. **On Leave** needs the leave to apply to.',
    },
  ],
  actions: [
    {
      anchor: 'manual-attendance.filter.company',
      label: 'Company filter',
      does: 'Chooses the company. The other filters and the list appear once one is chosen.',
    },
    {
      anchor: 'manual-attendance.filter.date',
      label: 'Date',
      does: 'The day to view and edit. It cannot be a future date; removing it resets it to today.',
    },
    {
      anchor: 'manual-attendance.filter.location',
      label: 'Location filter',
      does: 'Shows only employees of the chosen location.',
    },
    {
      anchor: 'manual-attendance.filter.department',
      label: 'Department filter',
      does: 'Shows only employees of the chosen department.',
    },
    {
      anchor: 'manual-attendance.filter.employee',
      label: 'Employee filter',
      does: 'Shows only the chosen employee.',
    },
    {
      anchor: 'manual-attendance.filters.reset',
      label: 'Reset',
      does: 'Clears the filters and sets the date back to today.',
    },
    {
      anchor: 'manual-attendance.filters.more',
      label: 'More Actions',
      does: 'Opens a panel holding **Bulk Actions** and, for users who may see it, the history of manual changes.',
    },
    {
      anchor: 'manual-attendance.filters.bulk',
      label: 'Bulk Actions',
      does: 'Opens a menu with **Bulk Update** and **Bulk Upload**. Each is available only with its permission and after a company is chosen.',
    },
    {
      anchor: 'manual-attendance.filters.bulk-update',
      label: 'Bulk Update',
      does: 'Opens a form to set the same status and times for many employees over a date range.',
      permission: 'update',
    },
    {
      anchor: 'manual-attendance.filters.bulk-upload',
      label: 'Bulk Upload',
      does: 'Opens a window to download a template (Excel, CSV or JSON), fill it in and upload it. Every row is checked first; you then import the valid rows. Rows on locked attendance are rejected with "Attendance is Locked." Past uploads and their error reports are under Upload History.',
      permission: 'bulk-upload',
    },
    {
      anchor: 'manual-attendance.filters',
      label: 'Action bar',
      does: 'Holds Reset, Bulk Actions and, for users who may see it, the history of manual changes.',
    },
    {
      anchor: 'manual-attendance.list.search',
      label: 'Search',
      does: 'Finds employees in the list by name or ID.',
    },
    {
      anchor: 'manual-attendance.list',
      label: 'Employees list',
      does: 'One row per active employee for the chosen date. Click a row to edit it, then use **Save** or **Cancel** in the row. A padlock row is locked and cannot be edited. Badges link to a leave or regularization request the employee has made for the day.',
    },
    {
      anchor: 'manual-attendance.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'manual-attendance.bulk.submit',
      label: 'Bulk Update (in the form)',
      does: 'Applies the status and times to every ticked employee on every date in the range, then shows a summary of what worked and what failed.',
      permission: 'update',
    },
    {
      anchor: 'manual-attendance.bulk.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'manual-attendance.result',
      label: 'Bulk Submission Summary',
      does: 'Shows how many employees were processed, how many succeeded and a table of the ones that failed with the reason.',
    },
  ],
  fields: [
    {
      anchor: 'manual-attendance.bulk.field.start_date',
      group: 'Bulk Update Attendance',
      label: 'Start Date',
      required: true,
      meaning: 'The first date to update.',
      rules: 'Cannot be in the future.',
    },
    {
      anchor: 'manual-attendance.bulk.field.end_date',
      group: 'Bulk Update Attendance',
      label: 'End Date',
      required: true,
      meaning: 'The last date to update. Use the same date as the start for one day.',
      rules: 'Cannot be before the start date or in the future.',
    },
    {
      anchor: 'manual-attendance.bulk.field.location',
      group: 'Bulk Update Attendance',
      label: 'Location',
      meaning: 'Narrows the employee list to one location.',
    },
    {
      anchor: 'manual-attendance.bulk.field.department',
      group: 'Bulk Update Attendance',
      label: 'Department',
      meaning: 'Narrows the employee list to one department.',
    },
    {
      anchor: 'manual-attendance.bulk.field.employees',
      group: 'Bulk Update Attendance',
      label: 'Select Employees',
      required: true,
      meaning: 'The employees to update. Search, then tick them, or select everyone shown.',
    },
    {
      anchor: 'manual-attendance.bulk.field.status',
      group: 'Bulk Update Attendance',
      label: 'Status',
      required: true,
      meaning: 'The status to set. Choosing Absent, Holiday or On Leave clears the times.',
      example: 'Present',
    },
    {
      anchor: 'manual-attendance.bulk.field.leave_type',
      group: 'Bulk Update Attendance',
      label: 'Leave Type',
      required: true,
      meaning: 'The leave the day is charged to. Shown only when the status is On Leave.',
    },
    {
      anchor: 'manual-attendance.bulk.field.check_in_time',
      group: 'Bulk Update Attendance',
      label: 'Check In Time',
      required: true,
      meaning: 'When the employees arrived. Filled from the shift when possible. Not needed for Absent, Holiday or On Leave.',
      example: '09:00',
    },
    {
      anchor: 'manual-attendance.bulk.field.check_out_time',
      group: 'Bulk Update Attendance',
      label: 'Check Out Time',
      required: true,
      meaning: 'When the employees left.',
      rules: 'Must be after the check-in time.',
      example: '18:00',
    },
    {
      anchor: 'manual-attendance.bulk.field.check_in_location',
      group: 'Bulk Update Attendance',
      label: 'Check In Location',
      meaning: 'Where the employees checked in. Defaults to Manual Entry.',
    },
    {
      anchor: 'manual-attendance.bulk.field.check_out_location',
      group: 'Bulk Update Attendance',
      label: 'Check Out Location',
      meaning: 'Where the employees checked out. Defaults to Manual Entry.',
    },
    {
      anchor: 'manual-attendance.bulk.field.remarks',
      group: 'Bulk Update Attendance',
      label: 'Remarks',
      meaning: 'Why the attendance was entered by hand. It is kept on the record and shown on Attendance Records.',
    },
  ],
  flows: [
    {
      id: 'fix-one-day',
      title: 'Correct one employee’s day',
      steps: [
        {
          anchor: 'manual-attendance.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company.',
        },
        {
          anchor: 'manual-attendance.filter.date',
          title: 'Choose the day',
          text: 'Pick the **Date** to correct.',
        },
        {
          anchor: 'manual-attendance.list',
          title: 'Edit the row',
          text: 'Click the employee’s row, set the status, times and remarks, then click **Save** in the row.',
          result: 'The record is created or updated and the hours are recalculated.',
        },
      ],
    },
    {
      id: 'bulk-update',
      title: 'Update many employees at once',
      steps: [
        {
          anchor: 'manual-attendance.filters.more',
          title: 'Open More Actions',
          text: 'Choose the company, then click **More Actions**.',
          next: 'click',
        },
        {
          anchor: 'manual-attendance.filters.bulk',
          title: 'Open Bulk Actions',
          text: 'Click **Bulk Actions**.',
          next: 'click',
        },
        {
          anchor: 'manual-attendance.filters.bulk-update',
          title: 'Open the form',
          text: 'Click **Bulk Update**.',
          next: 'click',
        },
        {
          anchor: 'manual-attendance.bulk.field.start_date',
          title: 'Choose the dates',
          text: 'Set the **Start Date** and **End Date**.',
        },
        {
          anchor: 'manual-attendance.bulk.field.employees',
          title: 'Choose the employees',
          text: 'Search and tick the employees to update.',
        },
        {
          anchor: 'manual-attendance.bulk.field.status',
          title: 'Choose the status',
          text: 'Pick the **Status**, then fill in the times and **Remarks**.',
        },
        {
          anchor: 'manual-attendance.bulk.submit',
          title: 'Save',
          text: 'Click **Bulk Update**.',
          result: 'A summary shows what was saved and lists any employee or date that failed, with the reason.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The Manual Attendance page',
      caption: 'Choose a company and a date to see every employee.',
    },
    {
      id: 'bulk-menu',
      title: 'Bulk Actions',
      open: ['manual-attendance.filters.more', 'manual-attendance.filters.bulk'],
    },
    {
      id: 'bulk-update',
      title: 'Bulk Update Attendance',
      open: ['manual-attendance.filters.more', 'manual-attendance.filters.bulk', 'manual-attendance.filters.bulk-update'],
    },
  ],
  mask: [
    'manual-attendance.list',
    'manual-attendance.bulk.field.employees',
  ],
  faqs: [
    {
      q: 'Why can’t I edit a row?',
      a: 'The day is locked, or you lack the permission. Locked days must be unlocked on **Attendance Records**.',
    },
    {
      q: 'Why was an employee rejected in a bulk update?',
      a: 'The summary shows the reason per employee and date. Common causes are a locked date, a future date, a missing leave type or a check-out before check-in.',
    },
    {
      q: 'Will attendance overwrite my manual entry?',
      a: 'No. A record you save here is marked as corrected by hand, so later syncs and recalculations leave it as you set it.',
    },
    {
      q: 'Why is there no Bulk Actions menu?',
      a: 'Choose a company first, and check you have the update or bulk-upload permission.',
    },
  ],
  related: ['record-attendance', 'attendance-regularization-request', 'attendance-regularization', 'attendance-settings'],
})
