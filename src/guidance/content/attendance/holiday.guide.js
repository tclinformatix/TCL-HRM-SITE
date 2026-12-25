import { defineGuide } from '../../schema.js'

/**
 * Holiday Management — src/app/(admin)/attendance/holiday/
 * (tabs: company-holiday/, employee-specific-holiday/)
 */
export default defineGuide({
  key: 'holiday',
  version: 2,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Holiday Management',
  route: '/attendance/holiday',
  summary: 'Holidays and weekly days off decide which days attendance expects people at work. A **Company Holiday** applies to the whole company or one location; an **Employee Specific Holiday** gives one employee their own weekly days off. Set these up before attendance is recorded, since a holiday is never marked absent.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Weekends are weekly holidays',
      body: 'Create a **Weekly** company holiday and tick the days off, for example Friday and Saturday. Those days become the company’s weekend. Without one, every day is treated as a normal day.',
    },
    {
      title: 'What a holiday changes',
      body: 'On a holiday nobody is marked absent, and every hour someone does work counts as overtime when overtime is on. Saving, editing or deleting a holiday recalculates the attendance of the days it touches.',
    },
    {
      title: 'Whole company or one location',
      body: 'Leave **Location** empty for a holiday that applies everywhere. Choose a location to limit it to that site. A company-wide holiday also applies to every location.',
    },
    {
      title: 'Personal weekly days off',
      body: 'Use **Employee Specific Holiday** for someone whose weekly days off differ from the company’s, such as a person who rests on Sunday. Each employee has one record with their days.',
    },
  ],
  actions: [
    {
      anchor: 'holiday.tab.company',
      label: 'Company Holiday tab',
      does: 'Shows the holidays of a company: one-off, weekly, monthly and yearly.',
    },
    {
      anchor: 'holiday.tab.employee',
      label: 'Employee Specific Holiday tab',
      does: 'Shows the weekly days off set for individual employees.',
    },
    {
      anchor: 'holiday.company.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose holidays are listed.',
    },
    {
      anchor: 'holiday.company.filter.location',
      label: 'Location filter',
      does: 'Shows only holidays for the chosen location.',
    },
    {
      anchor: 'holiday.company.filters.create',
      label: 'Add Holiday',
      does: 'Opens the form to add a company holiday.',
      permission: 'create',
    },
    {
      anchor: 'holiday.company.filters.reset',
      label: 'Reset (company holidays)',
      does: 'Clears the location filter. It is greyed out while none is applied.',
    },
    {
      anchor: 'holiday.company.list',
      label: 'Company holidays list',
      does: 'One row per holiday. Click a row to see it; row actions edit, delete or show the history of a holiday.',
    },
    {
      anchor: 'holiday.company.create.submit',
      label: 'Create Holiday',
      does: 'Saves the holiday and recalculates the attendance of the days it covers.',
      permission: 'create',
    },
    {
      anchor: 'holiday.company.create.cancel',
      label: 'Cancel (add)',
      does: 'Closes the form without saving.',
    },
    {
      anchor: 'holiday.company.edit.submit',
      label: 'Update Holiday',
      does: 'Saves the changes and recalculates the attendance of the days affected.',
      permission: 'update',
    },
    {
      anchor: 'holiday.employee.filter.company',
      label: 'Company filter (employees)',
      does: 'Chooses the company whose employees are listed.',
    },
    {
      anchor: 'holiday.employee.filters.more',
      label: 'More Actions (employees)',
      does: 'Opens a panel with Audit History, Bulk Update and Add Holiday, for the ones you have permission to use.',
    },
    {
      anchor: 'holiday.employee.filters.add',
      label: 'Add Holiday (employee)',
      does: 'Opens the form to give one employee their own weekly days off.',
      permission: 'create',
    },
    {
      anchor: 'holiday.employee.filters.bulk',
      label: 'Bulk Update',
      does: 'Gives the same days off to many employees at once. Employees who already have days off are changed to the days you choose.',
      permission: 'update',
    },
    {
      anchor: 'holiday.employee.filters.reset',
      label: 'Reset (employees)',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'holiday.employee.list',
      label: 'Employee specific holidays list',
      does: 'One row per employee with their days off. Click a row to see it; row actions edit or delete it.',
    },
    {
      anchor: 'holiday.employee.create.submit',
      label: 'Add Holiday (in the form)',
      does: 'Saves the employee’s days off. The employee and at least one day are required.',
      permission: 'create',
    },
    {
      anchor: 'holiday.employee.bulk.submit',
      label: 'Apply Bulk Update',
      does: 'Saves the days for every ticked employee. It stays disabled until at least one employee and one day are chosen.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'holiday.company.create.field.company',
      group: 'Add New Company Holiday',
      label: 'Company',
      required: true,
      meaning: 'The company the holiday belongs to. Pre-filled from the selected company on the page and hidden automatically if you only have access to one company.',
    },
    {
      anchor: 'holiday.company.create.field.location',
      group: 'Add New Company Holiday',
      label: 'Location',
      meaning: 'Limits the holiday to one location. Leave it empty (**All Locations**) for the whole company.',
    },
    {
      anchor: 'holiday.company.create.field.name',
      group: 'Add New Company Holiday',
      label: 'Holiday Name',
      required: true,
      meaning: 'What the day is called.',
      format: 'Up to 150 characters.',
      example: 'Independence Day',
    },
    {
      anchor: 'holiday.company.create.field.type',
      group: 'Add New Company Holiday',
      label: 'Holiday Type',
      meaning: 'How often it repeats. Leave all three unticked for a one-time holiday. Weekly repeats on chosen weekdays, Monthly on the same day each month, Yearly on the same date each year.',
      rules: 'Only one type can be ticked.',
    },
    {
      anchor: 'holiday.company.create.field.non_working_days',
      group: 'Add New Company Holiday',
      label: 'Non-working Days',
      required: true,
      meaning: 'The weekdays that are days off. Shown only for a Weekly holiday.',
      example: 'Friday, Saturday',
    },
    {
      anchor: 'holiday.company.create.field.date',
      group: 'Add New Company Holiday',
      label: 'Start Date',
      required: true,
      meaning: 'The first day of the holiday. For a monthly or yearly holiday it also gives the day, or day and month, that repeats. Not shown for a Weekly holiday.',
    },
    {
      anchor: 'holiday.company.create.field.end_date',
      group: 'Add New Company Holiday',
      label: 'End Date',
      required: true,
      meaning: 'The last day of the holiday. Use the same date as the start for a single day.',
      rules: 'Cannot be before the start date.',
    },
    {
      anchor: 'holiday.company.create.field.description',
      group: 'Add New Company Holiday',
      label: 'Description',
      meaning: 'An optional note about the holiday.',
      format: 'Up to 500 characters.',
    },
    {
      anchor: 'holiday.company.edit.field.name',
      group: 'Edit Company Holiday',
      label: 'Holiday Name',
      required: true,
      meaning: 'What the day is called.',
    },
    {
      anchor: 'holiday.company.edit.field.non_working_days',
      group: 'Edit Company Holiday',
      label: 'Non-working Days',
      meaning: 'The weekdays that are days off, for a Weekly holiday.',
    },
    {
      anchor: 'holiday.employee.create.field.employee',
      group: 'Add Employee Specific Holiday',
      label: 'Employee',
      required: true,
      meaning: 'The person whose weekly days off are being set. Each employee can have only one record; to change it, edit the existing one.',
    },
    {
      anchor: 'holiday.employee.create.field.holiday_days',
      group: 'Add Employee Specific Holiday',
      label: 'Holiday Days',
      required: true,
      meaning: 'The weekdays this employee does not work. Attendance on these days is treated like a holiday.',
      rules: 'At least one day.',
    },
    {
      anchor: 'holiday.employee.bulk.field.filters',
      group: 'Bulk Update',
      label: 'Filter Employees',
      meaning: 'Narrows the list of employees below by company, location, department and designation.',
    },
    {
      anchor: 'holiday.employee.bulk.field.employees',
      group: 'Bulk Update',
      label: 'Select Employees',
      required: true,
      meaning: 'The employees who get the days. Search, then tick them, or select everyone shown.',
    },
    {
      anchor: 'holiday.employee.bulk.field.holiday_days',
      group: 'Bulk Update',
      label: 'Define Holiday Days',
      required: true,
      meaning: 'The weekdays to set as days off for every ticked employee.',
    },
  ],
  flows: [
    {
      id: 'set-weekend',
      title: 'Set the company weekend',
      summary: 'Needed once per company so weekends are not treated as working days.',
      steps: [
        {
          anchor: 'holiday.company.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company.',
        },
        {
          anchor: 'holiday.company.filters.create',
          title: 'Open the form',
          text: 'Click **Add Holiday**.',
          next: 'click',
        },
        {
          anchor: 'holiday.company.create.field.name',
          title: 'Name it',
          text: 'Type a **Holiday Name**.',
          fill: 'Weekend',
        },
        {
          anchor: 'holiday.company.create.field.type',
          title: 'Make it weekly',
          text: 'Tick **Weekly** under **Holiday Type**.',
          act: [{ anchor: 'holiday.company.create.field.type', do: 'tick' }],
        },
        {
          anchor: 'holiday.company.create.field.non_working_days',
          title: 'Choose the days off',
          text: 'Click each weekday that is a day off, such as Friday and Saturday.',
        },
        {
          anchor: 'holiday.company.create.submit',
          title: 'Save',
          text: 'Click **Create Holiday**.',
          result: 'The weekend appears in the list. Attendance for those days is recalculated.',
        },
      ],
    },
    {
      id: 'add-public-holiday',
      title: 'Add a public holiday',
      steps: [
        {
          anchor: 'holiday.company.filters.create',
          title: 'Open the form',
          text: 'Choose the company, then click **Add Holiday**.',
          next: 'click',
        },
        {
          anchor: 'holiday.company.create.field.name',
          title: 'Name it',
          text: 'Type the **Holiday Name**.',
          fill: 'Independence Day',
        },
        {
          anchor: 'holiday.company.create.field.date',
          title: 'Set the dates',
          text: 'Pick the **Start Date** and **End Date**. Tick **Yearly** first if it repeats every year.',
        },
        {
          anchor: 'holiday.company.create.submit',
          title: 'Save',
          text: 'Click **Create Holiday**.',
        },
      ],
    },
    {
      id: 'employee-days-off',
      title: 'Give an employee their own days off',
      steps: [
        {
          anchor: 'holiday.tab.employee',
          title: 'Open the tab',
          text: 'Open **Employee Specific Holiday**.',
          next: 'click',
        },
        {
          anchor: 'holiday.employee.filters.more',
          title: 'Open More Actions',
          text: 'Choose the company, then click **More Actions**.',
          next: 'click',
        },
        {
          anchor: 'holiday.employee.filters.add',
          title: 'Open the form',
          text: 'Click **Add Holiday**.',
          next: 'click',
        },
        {
          anchor: 'holiday.employee.create.field.employee',
          title: 'Choose the employee',
          text: 'Search for the person in **Employee**.',
        },
        {
          anchor: 'holiday.employee.create.field.holiday_days',
          title: 'Tick the days',
          text: 'Tick each weekday the person does not work.',
        },
        {
          anchor: 'holiday.employee.create.submit',
          title: 'Save',
          text: 'Click **Add Holiday**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'company',
      title: 'Holiday Management — Company Holiday',
      caption: 'Choose a company to see its holidays.',
    },
    {
      id: 'company-add',
      title: 'Add New Company Holiday',
      open: ['holiday.company.filters.create'],
    },
    {
      id: 'employee',
      title: 'Holiday Management — Employee Specific Holiday',
      open: ['holiday.tab.employee'],
    },
    {
      id: 'employee-bulk',
      title: 'Bulk Update Employee Specific Holidays',
      open: ['holiday.tab.employee', 'holiday.employee.filters.more', 'holiday.employee.filters.bulk'],
    },
  ],
  mask: [
    'holiday.employee.list',
    'holiday.employee.create.field.employee',
    'holiday.employee.bulk.field.employees',
  ],
  faqs: [
    {
      q: 'Why is there no Add Holiday button?',
      a: 'Either you do not have the create permission, or on Employee Specific Holiday no company is chosen yet (open More Actions after selecting a company).',
    },
    {
      q: 'Why was an employee marked absent on a day I expected to be a holiday?',
      a: 'The holiday is not set for that company, location or employee. Check the list, and note a holiday limited to one location does not apply to others.',
    },
    {
      q: 'What happens to attendance already recorded on a new holiday?',
      a: 'It is recalculated. Hours worked on a holiday count as overtime when overtime is on, and locked months are not changed.',
    },
    {
      q: 'Why can’t I add a second record for an employee?',
      a: 'Each employee has one record of days off. Edit the existing one instead.',
    },
  ],
  related: ['attendance-settings', 'workshifts', 'overtime', 'record-attendance'],
})
