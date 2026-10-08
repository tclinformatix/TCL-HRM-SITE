import { defineGuide } from '../../schema.js'

/**
 * Attendance Records — src/app/(admin)/attendance/record-attendance/
 */
export default defineGuide({
  key: 'record-attendance',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Attendance Records',
  route: '/attendance/record-attendance',
  summary: 'One row per employee for one day: when they checked in and out, the hours worked, overtime and the resulting status. Records are built automatically from the punches fetched from the BioTime devices, so this page is where you check a day, fetch missing punches, lock a finished period and export reports.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Where the records come from',
      body: 'Attendance is calculated from device punches against each employee’s work shift and the company’s settings, holidays and approved leave. You do not type records here; use **Manual Attendance** for corrections that cannot come from a device, or a regularization request for an employee’s own correction.',
    },
    {
      title: 'Statuses',
      body: '**Present**, **Late** (arrived after the shift start plus grace), **Half Day** (set manually only), **Absent**, **On Leave**, **Exchanged Leave** and **Holiday**. A day is not marked absent before the employee’s shift has started.',
    },
    {
      title: 'Hours and overtime',
      body: '**Work Hours** are the hours worked on the day. **Overtime Hours** are the part of them past the shift end (all of them on a holiday); they are included in the work hours and are never added on top.',
    },
    {
      title: 'Provisional and locked records',
      body: 'A **?** beside a status means the punches behind it may be incomplete, for example because the sync has not fetched that day yet; run **Sync BioTime** for the day. A padlock means the record is locked. Locked records, and records corrected by hand or by an approved regularization, are protected: syncing and recalculation do not change them.',
    },
    {
      title: 'Locking',
      body: 'Attendance of the previous month locks automatically on the lock day set in **Attendance Settings**, and approving payroll locks the months it covers. You can also lock or unlock any date range here with the **Lock** or **Unlock** button.',
    },
  ],
  actions: [
    {
      anchor: 'record-attendance.health',
      label: 'Sync health banner',
      does: 'Appears when the attendance sync from BioTime has stopped or is falling behind. Records shown may be missing recent punches until it is fixed. Click **Details** for the cause; close it to hide it until the problem changes.',
    },
    {
      anchor: 'record-attendance.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose records are shown. Nothing loads until one is chosen.',
    },
    {
      anchor: 'record-attendance.filter.date',
      label: 'Date',
      does: 'The day to show. It is required and cannot be a future date; removing it resets it to today.',
    },
    {
      anchor: 'record-attendance.filter.location',
      label: 'Location filter',
      does: 'Shows only employees working at the chosen location.',
    },
    {
      anchor: 'record-attendance.filter.department',
      label: 'Department filter',
      does: 'Shows only employees of the chosen department.',
    },
    {
      anchor: 'record-attendance.filter.status',
      label: 'Status filter',
      does: 'Shows only records with the chosen status. You can also click a tile in the analytics to set it.',
    },
    {
      anchor: 'record-attendance.filters.analytics',
      label: 'Show Analytics',
      does: 'Shows or hides a summary of the whole company for the chosen day: how many were scheduled, attended, late, absent and on leave, with charts and a list of days that need attention.',
    },
    {
      anchor: 'record-attendance.filters.reset',
      label: 'Reset',
      does: 'Clears location, department, status and search, and sets the date back to today.',
    },
    {
      anchor: 'record-attendance.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with Audit History, Lock or Unlock, Sync BioTime and Export Reports, for the ones you have permission to use.',
    },
    {
      anchor: 'record-attendance.filters.audit',
      label: 'Audit History',
      does: 'Shows every change made to attendance records of the company, and who made it.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'record-attendance.filters.lock',
      label: 'Lock / Unlock',
      does: 'Opens a form to lock or unlock a range of dates for the company. The button reads Unlock when the chosen day is already locked.',
      permission: 'lock_unlock_attendance',
    },
    {
      anchor: 'record-attendance.filters.sync',
      label: 'Sync BioTime',
      does: 'Opens a form to fetch punches from BioTime for a date range and recalculate attendance for them.',
      permission: 'update',
    },
    {
      anchor: 'record-attendance.filters.export',
      label: 'Export Reports',
      does: 'Opens the choice of company reports to export: daily, monthly summarized, monthly calendar or a custom range, as PDF or Excel.',
      permission: 'export',
    },
    {
      anchor: 'record-attendance.analytics',
      label: 'Attendance Analytics',
      does: 'Company-wide figures for the chosen day, not narrowed by the status filter. Tiles show Scheduled, Attended, Late, Absent, On Leave and Overtime; click a status tile to filter the table. Below are charts and a “Needs attention” list such as late arrivals, missing checkouts and provisional data.',
    },
    {
      anchor: 'record-attendance.list.search',
      label: 'Search',
      does: 'Finds employees by name or ID as you type.',
    },
    {
      anchor: 'record-attendance.list',
      label: 'Attendance records list',
      does: 'One row per employee. Click a row to read the punches and remarks behind it. **Employee Reports** opens that employee’s daily, weekly, monthly or custom-range report, and the history button shows changes to the record.',
    },
    {
      anchor: 'record-attendance.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'record-attendance.sync.submit',
      label: 'Start Sync',
      does: 'Fetches punches for the dates and recalculates attendance. It can take a while for a long range.',
      permission: 'update',
    },
    {
      anchor: 'record-attendance.lock.submit',
      label: 'Lock Records / Unlock Records',
      does: 'Locks or unlocks every record of the company in the date range. Unlocking is logged with who did it.',
      permission: 'lock_unlock_attendance',
    },
    {
      anchor: 'record-attendance.export',
      label: 'Select Company Report Type',
      does: 'Choose a report. After choosing, pick the PDF or Excel download in the next step.',
    },
  ],
  fields: [
    {
      anchor: 'record-attendance.sync.field.start_date',
      group: 'Sync from BioTime',
      label: 'Start Date',
      required: true,
      meaning: 'The first day to fetch punches for.',
      rules: 'Cannot be after the end date or in the future.',
    },
    {
      anchor: 'record-attendance.sync.field.end_date',
      group: 'Sync from BioTime',
      label: 'End Date',
      required: true,
      meaning: 'The last day to fetch punches for.',
      rules: 'Cannot be before the start date or in the future.',
    },
    {
      anchor: 'record-attendance.sync.field.location',
      group: 'Sync from BioTime',
      label: 'Location',
      meaning: 'Sync only the employees of one location. Leave empty to sync the whole company.',
    },
    {
      anchor: 'record-attendance.lock.field.start_date',
      group: 'Lock / Unlock',
      label: 'Start Date',
      required: true,
      meaning: 'The first day of the period to lock or unlock.',
    },
    {
      anchor: 'record-attendance.lock.field.end_date',
      group: 'Lock / Unlock',
      label: 'End Date',
      required: true,
      meaning: 'The last day of the period to lock or unlock.',
      rules: 'Cannot be before the start date or in the future.',
    },
  ],
  flows: [
    {
      id: 'check-a-day',
      title: 'Check a day’s attendance',
      steps: [
        {
          anchor: 'record-attendance.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company.',
        },
        {
          anchor: 'record-attendance.filter.date',
          title: 'Choose the day',
          text: 'Pick the **Date**. Today is chosen by default.',
        },
        {
          anchor: 'record-attendance.filters.analytics',
          title: 'See the summary',
          text: 'Click **Show Analytics** for the company-wide picture of the day.',
          next: 'click',
        },
        {
          anchor: 'record-attendance.list',
          title: 'Open a record',
          text: 'Click a row to read the punches behind a status, or **Employee Reports** for a longer view.',
        },
      ],
    },
    {
      id: 'fix-missing-punches',
      title: 'Fetch missing punches',
      summary: 'Use when a day shows the ? mark or the sync health banner is showing.',
      steps: [
        {
          anchor: 'record-attendance.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**.',
          next: 'click',
        },
        {
          anchor: 'record-attendance.filters.sync',
          title: 'Open the form',
          text: 'Click **Sync BioTime**.',
          next: 'click',
        },
        {
          anchor: 'record-attendance.sync.field.start_date',
          title: 'Choose the dates',
          text: 'Set the **Start Date** and **End Date**; optionally a **Location**.',
        },
        {
          anchor: 'record-attendance.sync.submit',
          title: 'Start',
          text: 'Click **Start Sync**.',
          result: 'Punches are fetched and the days recalculated. Locked and regularized records are not changed.',
        },
      ],
    },
    {
      id: 'lock-period',
      title: 'Lock a finished period',
      steps: [
        {
          anchor: 'record-attendance.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**.',
          next: 'click',
        },
        {
          anchor: 'record-attendance.filters.lock',
          title: 'Open the form',
          text: 'Click **Lock**.',
          next: 'click',
        },
        {
          anchor: 'record-attendance.lock.field.start_date',
          title: 'Choose the period',
          text: 'Set the **Start Date** and **End Date** of the period to lock.',
        },
        {
          anchor: 'record-attendance.lock.submit',
          title: 'Lock',
          text: 'Click **Lock Records**.',
          result: 'Records in the period show a padlock and can no longer be recalculated or edited until unlocked.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The Attendance Records page',
      caption: 'Choose a company and a date to see its attendance.',
    },
    {
      id: 'analytics',
      title: 'Attendance Analytics',
      open: ['record-attendance.filters.analytics'],
    },
    {
      id: 'more',
      title: 'More Actions',
      open: ['record-attendance.filters.more'],
    },
    {
      id: 'sync',
      title: 'Sync from BioTime',
      open: ['record-attendance.filters.more', 'record-attendance.filters.sync'],
    },
    {
      id: 'export',
      title: 'Select Company Report Type',
      open: ['record-attendance.filters.more', 'record-attendance.filters.export'],
    },
  ],
  mask: [
    'record-attendance.list',
  ],
  faqs: [
    {
      q: 'Why does an employee show Absent when they were at work?',
      a: 'Their punches may not have been fetched. Run **Sync BioTime** for the day. If it persists, check the employee has a work shift and that the device punch is mapped to them.',
    },
    {
      q: 'Why is no one marked absent for today yet?',
      a: 'A day is not marked absent until the employee’s shift has started, and it is finalised after the shift ends.',
    },
    {
      q: 'Why can’t I change a locked record?',
      a: 'Locked records are protected. Unlock the period first if you have permission, or ask for a regularization.',
    },
    {
      q: 'Why are there no Lock, Sync or Export buttons?',
      a: 'They need their own permissions and appear inside **More Actions**. Ask an administrator to grant them.',
    },
    {
      q: 'What does the ? beside a status mean?',
      a: 'The punches behind it may be incomplete. Sync the day, then check it again.',
    },
  ],
  related: ['attendance-settings', 'manual-attendance', 'attendance-regularization-request', 'attendance-reports', 'workshifts'],
})
