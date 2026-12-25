import { defineGuide } from '../../schema.js'

/**
 * Work Shift details — src/app/(admin)/attendance/workshifts/[id]/
 */
export default defineGuide({
  key: 'workshifts/detail',
  version: 2,
  updated: '2026-11-26',
  module: 'Attendance',
  title: 'Work Shift Details',
  route: '/attendance/workshifts/{shift}',
  entry: { row: 'workshifts.list', route: '/attendance/workshifts' },
  summary: 'One work shift: its time window, break, grace period and flags, and the employees currently assigned to it.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Changing it',
      body: 'Use the edit button in the header to change the name, location, department, times, break, grace period or flags. The change applies to how days are calculated from then on.',
    },
    {
      title: 'Who is assigned',
      body: 'The **Assigned Employees** list shows the people whose work schedule uses this shift. To move someone, change the shift on their profile; it cannot be done from here.',
    },
  ],
  actions: [
    {
      anchor: 'workshifts/detail.header',
      label: 'Header',
      does: 'Shows the shift name. It has the edit, history and delete buttons you are allowed to use, and a back button to the list.',
    },
    {
      anchor: 'workshifts/detail.specs',
      label: 'Work Shift Specifications',
      does: 'The shift’s time window, company, location, department, break, grace period, flexible, night and 24-hour flags and the repeat-late count.',
    },
    {
      anchor: 'workshifts/detail.employees',
      label: 'Assigned Employees',
      does: 'The employees on this shift. Search by name or ID.',
    },
    {
      anchor: 'workshifts/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves the updated work shift rules and reloads the specifications.',
      permission: 'update',
    },
    {
      anchor: 'workshifts/detail.edit.cancel',
      label: 'Cancel',
      does: 'Closes the edit form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'workshifts/detail.edit.field.company',
      group: 'Edit Work Shift',
      label: 'Company',
      meaning: 'The company this shift belongs to. It cannot be changed after creation.',
    },
    {
      anchor: 'workshifts/detail.edit.field.location',
      group: 'Edit Work Shift',
      label: 'Location',
      required: true,
      meaning: 'The site this shift applies to. Changing it clears the selected department.',
    },
    {
      anchor: 'workshifts/detail.edit.field.department',
      group: 'Edit Work Shift',
      label: 'Department',
      required: true,
      meaning: 'The department this shift applies to. Choices follow the selected location.',
    },
    {
      anchor: 'workshifts/detail.edit.field.name',
      group: 'Edit Work Shift',
      label: 'Shift Name',
      required: true,
      meaning: 'The name people pick the shift by.',
    },
    {
      anchor: 'workshifts/detail.edit.field.start_time',
      group: 'Edit Work Shift',
      label: 'Start Time',
      required: true,
      meaning: 'When the shift begins. Changing it changes who counts as late from then on.',
    },
    {
      anchor: 'workshifts/detail.edit.field.end_time',
      group: 'Edit Work Shift',
      label: 'End Time',
      required: true,
      meaning: 'When the shift ends. An end earlier than the start marks a night shift; equal start and end marks a 24-hour shift.',
    },
    {
      anchor: 'workshifts/detail.edit.field.break_duration_minutes',
      group: 'Edit Work Shift',
      label: 'Break Duration (Minutes)',
      meaning: 'Scheduled break deducted from hours worked unless Strict Attendance is enabled.',
    },
    {
      anchor: 'workshifts/detail.edit.field.grace_period_minutes',
      group: 'Edit Work Shift',
      label: 'Grace Period (Minutes)',
      meaning: 'Minutes after the start before an arrival is counted as late.',
      format: 'From 0 to 120 minutes.',
    },
    {
      anchor: 'workshifts/detail.edit.field.repeat_late_schedule',
      group: 'Edit Work Shift',
      label: 'Repeat Late Schedule (Count)',
      meaning: 'How often attendance refreshes during the shift (0 means end of day only).',
    },
    {
      anchor: 'workshifts/detail.edit.field.flexible_hours',
      group: 'Edit Work Shift',
      label: 'Flexible Hours',
      meaning: 'When checked, employees on this shift are never marked late.',
    },
    {
      anchor: 'workshifts/detail.edit.field.is_night_shift',
      group: 'Edit Work Shift',
      label: 'Night Shift',
      meaning: 'Marks a shift running past midnight so morning check-outs stay on the start date.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'A work shift',
      caption: 'The specifications, and who works this shift.',
    },
  ],
  mask: ['workshifts/detail.employees'],
  faqs: [
    {
      q: 'What does 24 Hour Shift mean?',
      a: 'The start and end times are the same, so the shift covers the full 24 hours from the start time.',
    },
  ],
  related: ['workshifts', 'employee'],
})
