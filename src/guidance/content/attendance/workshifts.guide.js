import { defineGuide } from '../../schema.js'

/**
 * Work Shifts — src/app/(admin)/attendance/workshifts/
 */
export default defineGuide({
  key: 'workshifts',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Work Shifts',
  route: '/attendance/workshifts',
  summary: 'A work shift is a daily time window, such as 09:00 to 18:00, with a break and a grace period. Attendance compares each employee’s punches with the shift they are assigned to, so late arrivals and overtime depend on getting shifts right. Use this page to find, create and open shifts.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'The company needs **Attendance Settings**, and the location and department the shift is for must exist. A shift is created for one company, one location and one department.',
    },
    {
      title: 'Giving shifts to employees',
      body: 'Creating a shift does not assign anyone to it. Each employee gets a shift in the **Work Schedule** step when they are added, or on their profile. An employee with no shift is calculated against a default 10:00–18:00 day.',
    },
    {
      title: 'Night, 24-hour and flexible shifts',
      body: 'A shift whose end is earlier than its start runs past midnight and is treated as a night shift, even if the box is not ticked. A shift whose start and end are the same is a 24-hour shift. On a flexible shift nobody is marked late.',
    },
    {
      title: 'Editing a shift',
      body: 'Changing times, break or grace changes how days are calculated from then on. Open the shift to edit it and see who is assigned.',
    },
  ],
  actions: [
    {
      anchor: 'workshifts.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose shifts are listed. The create button stays disabled until one is chosen.',
    },
    {
      anchor: 'workshifts.filter.location',
      label: 'Location filter',
      does: 'Shows only shifts for the chosen location.',
    },
    {
      anchor: 'workshifts.filter.department',
      label: 'Department filter',
      does: 'Shows only shifts for the chosen department. The choices follow the location when one is chosen.',
    },
    {
      anchor: 'workshifts.filters.create',
      label: 'Create Work Shift',
      does: 'Opens the form to add a shift. After saving, the new shift opens on its own page.',
      permission: 'create',
    },
    {
      anchor: 'workshifts.filters.reset',
      label: 'Reset',
      does: 'Clears the location and department filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'workshifts.filters',
      label: 'Action bar',
      does: 'Holds Reset, Create and, for users who may see it, the history of all shift changes.',
    },
    {
      anchor: 'workshifts.list.search',
      label: 'Search',
      does: 'Finds shifts by name, location name or department name as you type.',
    },
    {
      anchor: 'workshifts.list',
      label: 'Work shifts list',
      does: 'One row per shift with its time window, break and grace. Click a row to open it. Row actions open, delete or show the history of a shift.',
    },
    {
      anchor: 'workshifts.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'workshifts.create.submit',
      label: 'Create Work Shift (in the form)',
      does: 'Saves the shift. Company, location, department, name and both times are required.',
      permission: 'create',
    },
    {
      anchor: 'workshifts.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'workshifts.create.field.company',
      group: 'Create Work Shift',
      label: 'Company',
      required: true,
      meaning: 'The company the shift belongs to. Changing it clears the location and department.',
    },
    {
      anchor: 'workshifts.create.field.location',
      group: 'Create Work Shift',
      label: 'Location',
      required: true,
      meaning: 'The office or site the shift is for. The choices are the company’s locations.',
    },
    {
      anchor: 'workshifts.create.field.department',
      group: 'Create Work Shift',
      label: 'Department',
      required: true,
      meaning: 'The department the shift is for. The choices follow the chosen location.',
    },
    {
      anchor: 'workshifts.create.field.name',
      group: 'Create Work Shift',
      label: 'Shift Name',
      required: true,
      meaning: 'The name people will pick the shift by.',
      example: 'Morning Shift',
    },
    {
      anchor: 'workshifts.create.field.start_time',
      group: 'Create Work Shift',
      label: 'Start Time',
      required: true,
      meaning: 'When the shift begins. Arrivals after this time plus the grace period are late.',
      example: '09:00',
    },
    {
      anchor: 'workshifts.create.field.end_time',
      group: 'Create Work Shift',
      label: 'End Time',
      required: true,
      meaning: 'When the shift ends. Time worked after it counts as overtime when overtime is on.',
      rules: 'An end earlier than the start means the shift runs past midnight. The same start and end means a 24-hour shift.',
      example: '18:00',
    },
    {
      anchor: 'workshifts.create.field.break_duration_minutes',
      group: 'Create Work Shift',
      label: 'Break Duration (Minutes)',
      meaning: 'The scheduled break taken out of the hours worked on a day. With **Strict Attendance** on, real gaps between punches are used instead.',
      example: '60',
    },
    {
      anchor: 'workshifts.create.field.grace_period_minutes',
      group: 'Create Work Shift',
      label: 'Grace Period (Minutes)',
      meaning: 'How many minutes after the start an employee can arrive without being late. Lateness is counted only beyond it.',
      format: 'From 0 to 120 minutes.',
      example: '15',
    },
    {
      anchor: 'workshifts.create.field.repeat_late_schedule',
      group: 'Create Work Shift',
      label: 'Repeat Late Schedule (Count)',
      meaning: 'How often attendance is refreshed during the shift. 0 means no refresh until the end of the day; a number such as 2 refreshes every 2 hours, starting 30 minutes after the grace period ends.',
      rules: 'The refresh runs only on the company’s working days.',
      example: '0',
    },
    {
      anchor: 'workshifts.create.field.flexible_hours',
      group: 'Create Work Shift',
      label: 'Flexible Hours',
      meaning: 'Employees on this shift are never marked late, whenever they arrive.',
    },
    {
      anchor: 'workshifts.create.field.is_night_shift',
      group: 'Create Work Shift',
      label: 'Night Shift',
      meaning: 'The shift runs past midnight. A punch after midnight belongs to the day the shift started.',
      rules: 'A shift that ends earlier than it starts is treated as a night shift even if this is not ticked.',
    },
    {
      anchor: 'workshifts.edit.field.name',
      group: 'Edit Work Shift',
      label: 'Shift Name',
      required: true,
      meaning: 'The name people pick the shift by.',
    },
    {
      anchor: 'workshifts.edit.field.start_time',
      group: 'Edit Work Shift',
      label: 'Start Time',
      meaning: 'When the shift begins. Changing it changes who counts as late from then on.',
    },
    {
      anchor: 'workshifts.edit.field.grace_period_minutes',
      group: 'Edit Work Shift',
      label: 'Grace Period (Minutes)',
      meaning: 'Minutes after the start before an arrival is late.',
      format: 'From 0 to 120 minutes.',
    },
  ],
  flows: [
    {
      id: 'create-shift',
      title: 'Create a work shift',
      summary: 'Needed before employees can be given a schedule.',
      steps: [
        {
          anchor: 'workshifts.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company the shift is for.',
        },
        {
          anchor: 'workshifts.filters.create',
          title: 'Open the form',
          text: 'Click **Create Work Shift**.',
          next: 'click',
        },
        {
          anchor: 'workshifts.create.field.location',
          title: 'Choose where it applies',
          text: 'Pick the **Location**, then the **Department**.',
        },
        {
          anchor: 'workshifts.create.field.name',
          title: 'Name the shift',
          text: 'Type the **Shift Name**.',
          fill: 'Morning Shift',
        },
        {
          anchor: 'workshifts.create.field.start_time',
          title: 'Set the hours',
          text: 'Set the **Start Time** and **End Time**.',
        },
        {
          anchor: 'workshifts.create.field.grace_period_minutes',
          title: 'Set break and grace',
          text: 'Enter the **Break Duration** and **Grace Period**.',
          fill: '15',
        },
        {
          anchor: 'workshifts.create.submit',
          title: 'Save',
          text: 'Click **Create Work Shift**.',
          result: 'The shift opens on its own page, with no employees assigned yet.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The Work Shifts page',
      caption: 'Choose a company to see its shifts.',
    },
    {
      id: 'create',
      title: 'Create Work Shift',
      open: ['workshifts.filters.create'],
    },
  ],
  faqs: [
    {
      q: 'Why is Create Work Shift disabled?',
      a: 'No company is chosen yet. Choose one in **Company**.',
    },
    {
      q: 'Why can’t I pick a department?',
      a: 'Departments follow the location. Choose a **Location** first, and make sure the company has departments.',
    },
    {
      q: 'Why is an employee marked late on a flexible shift?',
      a: 'They are not. If someone is marked late, they are on a different shift or have none, so the default day applies. Check their schedule.',
    },
    {
      q: 'Can I delete a shift that employees use?',
      a: 'Check the **Assigned Employees** list on the shift first, and move those employees to another shift.',
    },
  ],
  related: ['workshifts/detail', 'attendance-settings', 'holiday', 'add-employee'],
})
