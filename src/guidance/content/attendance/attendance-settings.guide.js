import { defineGuide } from '../../schema.js'

/**
 * Attendance Settings — src/app/(admin)/attendance/attendance-settings/
 */
export default defineGuide({
  key: 'attendance-settings',
  version: 1,
  updated: '2026-11-02',
  module: 'Attendance',
  title: 'Attendance Settings',
  route: '/attendance/attendance-settings',
  summary: 'The company-wide rules for attendance: how many hours make a standard day, which punch sources count, whether overtime is paid and when each month is locked. Every company has one set of settings, and nothing in attendance works until it exists, so this is the first page of the Time & leave part.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Settings belong to a company. Choose the company first. If it has none yet, the page offers **Configure Attendance Settings**. Set this up before creating work shifts and holidays.',
    },
    {
      title: 'What a change affects',
      body: 'Standard work hours, overtime, strict attendance and working days change how days are calculated, so saving them recalculates attendance for the company. Lock settings only decide when months are locked and do not recalculate anything.',
    },
    {
      title: 'Strict attendance, in one line',
      body: 'Off: hours run from the first punch to the last punch of the day, less the shift’s scheduled break. On: every in and out punch is paired into a session, only time between an in and its out is counted, and the gaps become the break.',
    },
    {
      title: 'Punch window',
      body: 'Decides which punches count toward a day. By default a punch at **any time** counts, and the **Day starts at** time (00:00 unless changed) decides which day it belongs to: a punch at 00:03 counts for that new day. A night shift that runs past the day start keeps its morning check-out. Set **Accept punches before shift start** or **after shift end** to ignore punches further from the shift than that. A location can have its own punch window, which replaces the company’s for everyone working there. Changing either recalculates the last 62 days of attendance for the people affected; locked and regularized days are not touched.',
    },
    {
      title: 'Locking',
      body: 'On the lock day each month, the previous month’s attendance is locked. A locked day cannot be recalculated or edited, and a regularization cannot change it. Payroll approval also locks the months it covers.',
    },
  ],
  actions: [
    {
      anchor: 'attendance-settings.filter.company',
      label: 'Company',
      does: 'Chooses the company whose settings are shown. Until one is chosen nothing is listed.',
    },
    {
      anchor: 'attendance-settings.empty.create',
      label: 'Configure Attendance Settings',
      does: 'Opens the form to set up attendance for a company that has none yet.',
      permission: 'create',
    },
    {
      anchor: 'attendance-settings.pending',
      label: 'Pending Configuration',
      does: 'Shows that this company has no settings yet.',
    },
    {
      anchor: 'attendance-settings.filters.more',
      label: 'More Actions',
      does: 'Opens a panel with **Edit Settings**, **Reset Settings** and the history buttons, for the ones you have permission to use.',
    },
    {
      anchor: 'attendance-settings.filters.edit',
      label: 'Edit Settings',
      does: 'Opens the form with the current values so you can change them.',
      permission: 'update',
    },
    {
      anchor: 'attendance-settings.filters.reset-settings',
      label: 'Reset Settings',
      does: 'Deletes this company’s settings after you confirm. The page returns to **Pending Configuration** and the settings must be set up again.',
      permission: 'delete',
    },
    {
      anchor: 'attendance-settings.filters.record-history',
      label: 'History',
      does: 'Shows who changed this company’s settings, and when.',
      permission: 'audit-view',
    },
    {
      anchor: 'attendance-settings.filters',
      label: 'Action bar',
      does: 'Holds the history and edit controls. The history button for all settings changes appears here for users who may see model history.',
    },
    {
      anchor: 'attendance-settings.card.general',
      label: 'General & Shifts',
      does: 'Shows the standard work hours, the first day of the week and the working days.',
    },
    {
      anchor: 'attendance-settings.card.tracking',
      label: 'Tracking & Access',
      does: 'Shows geolocation, strict attendance and the accepted tracking methods.',
    },
    {
      anchor: 'attendance-settings.card.rules',
      label: 'Rules & Control',
      does: 'Shows whether overtime is on and when attendance is locked each month.',
    },
    {
      anchor: 'attendance-settings.card.punch-window',
      label: 'Punch Window',
      does: 'Shows the company’s punch window: how far before and after a shift punches count, and when the day starts.',
    },
    {
      anchor: 'attendance-settings.locations',
      label: 'Punch Window by Location',
      does: 'Lists every location with the punch window it uses. **Override** gives a location its own values, **Edit** changes them and **Remove** returns it to the company’s.',
    },
    {
      anchor: 'attendance-settings.create.tab.punch-window',
      label: 'Punch Window tab (create)',
      does: 'Shows how far before and after a shift punches count, and when the day starts. The defaults accept punches at any time.',
    },
    {
      anchor: 'attendance-settings.edit.tab.punch-window',
      label: 'Punch Window tab (edit)',
      does: 'Shows how far before and after a shift punches count, and when the day starts. Saving a change recalculates attendance.',
    },
    {
      anchor: 'attendance-settings.create.tab.days-methods',
      label: 'Working Days & Tracking tab (create)',
      does: 'Shows the working days and tracking methods.',
    },
    {
      anchor: 'attendance-settings.create.tab.rules',
      label: 'Validation & Locking tab (create)',
      does: 'Shows overtime, geolocation, strict attendance and the automatic lock.',
    },
    {
      anchor: 'attendance-settings.edit.tab.days-methods',
      label: 'Working Days & Tracking tab (edit)',
      does: 'Shows the working days and tracking methods.',
    },
    {
      anchor: 'attendance-settings.edit.tab.rules',
      label: 'Validation & Locking tab (edit)',
      does: 'Shows overtime, geolocation, strict attendance and the automatic lock.',
    },
    {
      anchor: 'attendance-settings.create.submit',
      label: 'Create Settings',
      does: 'Saves the settings for the company. At least one working day and one tracking method are required.',
      permission: 'create',
    },
    {
      anchor: 'attendance-settings.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'attendance-settings.edit.submit',
      label: 'Update Settings',
      does: 'Saves the changes. If a calculation setting changed, the company’s attendance is recalculated.',
      permission: 'update',
    },
    {
      anchor: 'attendance-settings.edit.cancel',
      label: 'Cancel (edit)',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'attendance-settings.create.field.company',
      group: 'Create Attendance Settings',
      label: 'Company',
      required: true,
      meaning: 'The company these rules apply to. It is filled from the page’s company and cannot be changed here. A company can have only one set of settings.',
    },
    {
      anchor: 'attendance-settings.create.field.standard_work_hours',
      group: 'General Settings',
      label: 'Standard Work Hours',
      required: true,
      meaning: 'The length of a normal working day for the company.',
      format: 'A number from 1 to 24, in steps of 0.5.',
      example: '8',
    },
    {
      anchor: 'attendance-settings.create.field.week_start_date',
      group: 'General Settings',
      label: 'Week Start Date',
      required: true,
      meaning: 'The day the company’s week begins. It is saved with the settings and shown on the page; attendance calculation does not depend on it.',
      example: 'Saturday',
    },
    {
      anchor: 'attendance-settings.create.field.working_days',
      group: 'Working Days & Tracking',
      label: 'Working Days',
      required: true,
      meaning: 'The days of the week the company normally works. The daily jobs that mark late arrivals and close each day run only on these days.',
      rules: 'At least one day. Days off such as Friday are set as weekly holidays on the **Holiday** page, and any weekly holiday counts as a weekend even if the day is ticked here.',
    },
    {
      anchor: 'attendance-settings.create.field.tracking_methods',
      group: 'Working Days & Tracking',
      label: 'Tracking Methods',
      required: true,
      meaning: 'The ways employees are allowed to record attendance: Biometric, Card, Mobile or Manual.',
      rules: 'At least one method.',
    },
    {
      anchor: 'attendance-settings.create.field.overtime_enabled',
      group: 'Validation & Locking',
      label: 'Overtime Enabled',
      meaning: 'When on, time worked after the shift ends is counted as overtime, and every hour worked on a holiday is overtime. When off, no overtime is recorded.',
      rules: 'Overtime is part of the hours worked, not extra on top of them. Switching it recalculates attendance.',
    },
    {
      anchor: 'attendance-settings.create.field.geolocation_required',
      group: 'Validation & Locking',
      label: 'Geolocation Required',
      meaning: 'Meant to require a location with each punch. It is saved and shown, but attendance does not check it yet, so turning it on changes nothing today.',
    },
    {
      anchor: 'attendance-settings.create.field.strict_attendance',
      group: 'Validation & Locking',
      label: 'Strict Attendance',
      meaning: 'How hours are counted from punches. On: only time between an in-punch and its out-punch counts, and the gaps are recorded as breaks. Off: hours run from the first punch to the last, less the shift’s scheduled break.',
      rules: 'Switching it recalculates attendance.',
    },
    {
      anchor: 'attendance-settings.create.field.auto_lock_enabled',
      group: 'Validation & Locking',
      label: 'Auto Lock Enabled',
      meaning: 'When on, the previous month’s attendance is locked automatically on the lock day. A locked record can no longer be recalculated or corrected.',
    },
    {
      anchor: 'attendance-settings.create.field.lock_day_of_month',
      group: 'Validation & Locking',
      label: 'Lock Day of Month',
      required: true,
      meaning: 'The day each month when the previous month is locked. With 5, January is locked on 5 February.',
      format: 'A number from 1 to 31.',
      rules: 'Shown only when Auto Lock is on. In a shorter month, a day such as 31 falls back to the last day of that month.',
    },
    {
      anchor: 'attendance-settings.edit.field.standard_work_hours',
      group: 'Edit Attendance Settings',
      label: 'Standard Work Hours',
      required: true,
      meaning: 'The length of a normal working day. Changing it recalculates attendance for the company.',
      format: 'A number from 1 to 24, in steps of 0.5.',
    },
    {
      anchor: 'attendance-settings.edit.field.working_days',
      group: 'Edit Attendance Settings',
      label: 'Working Days',
      required: true,
      meaning: 'The days of the week the company normally works. At least one is required.',
    },
    {
      anchor: 'attendance-settings.edit.field.strict_attendance',
      group: 'Edit Attendance Settings',
      label: 'Strict Attendance',
      meaning: 'Counts only the time between an in-punch and its out-punch. Changing it recalculates attendance.',
    },
    {
      anchor: 'attendance-settings.edit.field.lock_day_of_month',
      group: 'Edit Attendance Settings',
      label: 'Lock Day of Month',
      meaning: 'The day each month when the previous month is locked. Changing it does not unlock months that are already locked.',
    },
  ],
  flows: [
    {
      id: 'configure-settings',
      title: 'Set up attendance for a company',
      summary: 'Needed once per company, before shifts, holidays and attendance records.',
      company: 'unconfigured',
      steps: [
        {
          anchor: 'attendance-settings.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company to set up.',
        },
        {
          anchor: 'attendance-settings.empty.create',
          title: 'Open the form',
          text: 'Click **Configure Attendance Settings**.',
          next: 'click',
        },
        {
          anchor: 'attendance-settings.create.field.standard_work_hours',
          title: 'Set the standard day',
          text: 'Enter the **Standard Work Hours** and choose the **Week Start Date**.',
          fill: '8',
        },
        {
          anchor: 'attendance-settings.create.tab.days-methods',
          title: 'Open the next tab',
          text: 'Open **Working Days & Tracking**.',
          next: 'click',
        },
        {
          anchor: 'attendance-settings.create.field.working_days',
          title: 'Tick the working days',
          text: 'Tick each day the company works, then choose at least one **Tracking Method**.',
        },
        {
          anchor: 'attendance-settings.create.tab.rules',
          title: 'Open the rules',
          text: 'Open **Validation & Locking**.',
          next: 'click',
        },
        {
          anchor: 'attendance-settings.create.field.lock_day_of_month',
          title: 'Choose when months lock',
          text: 'Decide on overtime and strict attendance, and set the **Lock Day of Month**.',
        },
        {
          anchor: 'attendance-settings.create.submit',
          title: 'Save',
          text: 'Click **Create Settings**.',
          result: 'The three setting cards appear with the saved values.',
        },
      ],
    },
    {
      id: 'change-settings',
      title: 'Change a rule',
      steps: [
        {
          anchor: 'attendance-settings.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**.',
          next: 'click',
        },
        {
          anchor: 'attendance-settings.filters.edit',
          title: 'Open the form',
          text: 'Click **Edit Settings**.',
          next: 'click',
        },
        {
          anchor: 'attendance-settings.edit.tab.rules',
          title: 'Open the right tab',
          text: 'Open the tab that holds the rule, such as **Validation & Locking**.',
          next: 'click',
        },
        {
          anchor: 'attendance-settings.edit.submit',
          title: 'Save',
          text: 'Click **Update Settings**.',
          result: 'The cards show the new values. Calculation changes are applied to attendance in the background.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The Attendance Settings page',
      caption: 'Three cards summarise the company’s rules.',
    },
    {
      id: 'edit-general',
      title: 'Edit Attendance Settings — General Settings',
      open: ['attendance-settings.filters.more', 'attendance-settings.filters.edit'],
    },
    {
      id: 'edit-days',
      title: 'Edit Attendance Settings — Working Days & Tracking',
      open: ['attendance-settings.filters.more', 'attendance-settings.filters.edit', 'attendance-settings.edit.tab.days-methods'],
    },
    {
      id: 'edit-rules',
      title: 'Edit Attendance Settings — Validation & Locking',
      open: ['attendance-settings.filters.more', 'attendance-settings.filters.edit', 'attendance-settings.edit.tab.rules'],
    },
  ],
  faqs: [
    {
      q: 'An employee punched but the day shows absent.',
      a: 'Open the record to see its punch window. If a limit is set under **Punch Window**, punches further from the shift than that are ignored. With **Any time** on both sides every punch counts, and the **Day starts at** time decides which day it belongs to.',
    },
    {
      q: 'Why can’t I add work shifts or attendance for my company?',
      a: 'The company has no attendance settings yet. Choose it here and click **Configure Attendance Settings**.',
    },
    {
      q: 'Why is there no Edit Settings button?',
      a: 'You need the update permission. Ask an administrator to grant it.',
    },
    {
      q: 'I turned on Geolocation Required but nothing changed.',
      a: 'That is expected. The value is stored but attendance does not check it yet.',
    },
    {
      q: 'Can I unlock a month by changing the lock day?',
      a: 'No. The lock day only decides when future months lock; months already locked stay locked.',
    },
    {
      q: 'Where do I set Friday as a weekend?',
      a: 'Add a weekly holiday on the **Holiday** page. Working Days here decides which days the daily attendance jobs run.',
    },
  ],
  related: ['workshifts', 'holiday', 'overtime', 'record-attendance'],
})
