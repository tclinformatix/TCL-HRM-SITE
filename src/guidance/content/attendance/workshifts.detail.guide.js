import { defineGuide } from '../../schema.js'

/**
 * Work Shift details — src/app/(admin)/attendance/workshifts/[id]/
 */
export default defineGuide({
  key: 'workshifts/detail',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Work Shift Details',
  route: '/attendance/workshifts/{shift}',
  entry: { row: 'workshifts.list', route: '/attendance/workshifts' },
  summary: 'One work shift: its time window, break, grace period and flags, and the employees currently assigned to it.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Changing it',
      body: 'Use the edit button in the header to change the name, times, break, grace period or flags. The change applies to how days are calculated from then on.',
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
