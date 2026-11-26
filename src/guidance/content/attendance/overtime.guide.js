import { defineGuide } from '../../schema.js'

/**
 * Overtime Management — src/app/(admin)/attendance/overtime/
 * (tabs: overtime-type/, overtime-record/)
 */
export default defineGuide({
  key: 'overtime',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Overtime Management',
  route: '/attendance/overtime',
  summary: 'Overtime here is the pay side of extra hours. An **Overtime Type** sets how extra hours are rated, and an **Overtime Record** is a claim for an employee on a date, which is approved and then paid through payroll. Set up the types first, then record and approve claims.',
  audience: 'HR and payroll administrators.',
  sections: [
    {
      title: 'Two different things called overtime',
      body: 'Attendance records show the overtime hours worked, as a part of the hours worked on the day; they are not added on top. When overtime is on in **Attendance Settings**, attendance also creates a **Pending Approval** record here for each day with overtime, under the type **Non-Paid Overtime**, with the hours filled in and the hourly rate at 0. It does this only while an open pay period covers the day. You can also enter records yourself.',
    },
    {
      title: 'How the amount is worked out',
      body: 'Total Amount = Hours Worked × Hourly Rate × the type’s Rate Multiplier. A multiplier of 1.5 pays time and a half. It is calculated when the record is saved.',
    },
    {
      title: 'Life of a record',
      body: 'A new record is **Pending Approval**. If attendance is recalculated, a pending record’s hours follow it, and it is removed when the day no longer has overtime; an approved or paid record is left alone. An approver approves or rejects it from its details page, and a rejection needs a reason. Approved records are included in the pay run of their pay period and become **Paid** when payroll is approved. An approved or paid record can no longer be deleted, and a paid one can no longer be edited.',
    },
  ],
  actions: [
    {
      anchor: 'overtime.tab.type',
      label: 'Overtime Type tab',
      does: 'Shows the overtime types of a company and their rate multipliers.',
    },
    {
      anchor: 'overtime.tab.record',
      label: 'Overtime Record tab',
      does: 'Shows the overtime claims of a company’s employees and where each stands.',
    },
    {
      anchor: 'overtime.type.filter.company',
      label: 'Company filter (types)',
      does: 'Filters the listed overtime types by company and pre-fills the company when adding a new type.',
    },
    {
      anchor: 'overtime.type.filters.create',
      label: 'Add Overtime Type',
      does: 'Opens the form to add an overtime type.',
      permission: 'create',
    },
    {
      anchor: 'overtime.type.filters.reset',
      label: 'Reset (types)',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'overtime.type.list',
      label: 'Overtime types list',
      does: 'One row per type with its calculation type, multiplier and status. Click a row to see it; row actions edit, delete or show its history.',
    },
    {
      anchor: 'overtime.type.form.submit',
      label: 'Create / Save Changes (type)',
      does: 'Saves the overtime type. A code is generated from the name.',
      permission: 'create',
    },
    {
      anchor: 'overtime.record.filter.company',
      label: 'Company filter (records)',
      does: 'Chooses the company whose overtime records are listed.',
    },
    {
      anchor: 'overtime.record.filter.type',
      label: 'Overtime Type filter',
      does: 'Shows only records of the chosen type.',
    },
    {
      anchor: 'overtime.record.filter.employee',
      label: 'Employee filter',
      does: 'Shows only records of the chosen employee.',
    },
    {
      anchor: 'overtime.record.filter.status',
      label: 'Status filter',
      does: 'Shows only records that are Pending Approval, Approved, Rejected or Paid.',
    },
    {
      anchor: 'overtime.record.filters.create',
      label: 'Add Overtime Record',
      does: 'Opens the form to enter an overtime claim for an employee.',
      permission: 'create',
    },
    {
      anchor: 'overtime.record.filters.reset',
      label: 'Reset (records)',
      does: 'Clears the filters, including the status. It is greyed out while none is applied.',
    },
    {
      anchor: 'overtime.record.list',
      label: 'Overtime records list',
      does: 'One row per claim. Click a row to open it, where it can be approved or rejected. Row actions edit, delete or show the history.',
    },
    {
      anchor: 'overtime.record.form.submit',
      label: 'Create / Save Changes (record)',
      does: 'Saves the record as Pending Approval. The total is calculated from the hours, the rate and the type’s multiplier.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'overtime.type.form.field.company',
      group: 'Overtime Type',
      label: 'Company',
      required: true,
      meaning: 'The company the type belongs to. It cannot be changed once the type is saved.',
    },
    {
      anchor: 'overtime.type.form.field.overtime_name',
      group: 'Overtime Type',
      label: 'Overtime Name',
      required: true,
      meaning: 'What this kind of overtime is called. A short code is generated from it, and regenerated if you rename the type.',
      format: 'Up to 150 characters.',
      example: 'Holiday Overtime',
    },
    {
      anchor: 'overtime.type.form.field.calculation_type',
      group: 'Overtime Type',
      label: 'Calculation Type',
      required: true,
      meaning: 'Labels how the type is meant to be rated: Hourly Rate, Daily Rate or Salary Multiplier. The amount of a record is always hours × hourly rate × multiplier, whichever you choose.',
    },
    {
      anchor: 'overtime.type.form.field.rate_multiplier',
      group: 'Overtime Type',
      label: 'Rate Multiplier',
      required: true,
      meaning: 'How many times the hourly rate is paid for each overtime hour. 1.5 is time and a half, 2 is double.',
      format: 'More than 0 and up to 10, two decimals.',
      example: '1.50',
    },
    {
      anchor: 'overtime.type.form.field.is_active',
      group: 'Overtime Type',
      label: 'Is Active',
      meaning: 'Switch off to stop using the type without deleting it.',
    },
    {
      anchor: 'overtime.type.form.field.description',
      group: 'Overtime Type',
      label: 'Description',
      meaning: 'An optional note about when the type applies.',
      format: 'Up to 500 characters.',
    },
    {
      anchor: 'overtime.record.form.field.employee',
      group: 'Overtime Record',
      label: 'Employee',
      required: true,
      meaning: 'The person who worked the extra hours. It cannot be changed once the record is saved.',
    },
    {
      anchor: 'overtime.record.form.field.overtime_type',
      group: 'Overtime Record',
      label: 'Overtime Type',
      required: true,
      meaning: 'The type that decides the multiplier.',
    },
    {
      anchor: 'overtime.record.form.field.pay_period',
      group: 'Overtime Record',
      label: 'Pay Period',
      required: true,
      meaning: 'The pay period whose pay run will include this overtime.',
    },
    {
      anchor: 'overtime.record.form.field.overtime_date',
      group: 'Overtime Record',
      label: 'Overtime Date',
      required: true,
      meaning: 'The day the extra hours were worked. Today’s date is filled in.',
      rules: 'An employee can have only one record per overtime type per date.',
    },
    {
      anchor: 'overtime.record.form.field.hours_worked',
      group: 'Overtime Record',
      label: 'Hours Worked',
      required: true,
      meaning: 'The overtime hours being claimed for the day.',
      format: 'More than 0 and up to 24.',
      example: '2.5',
    },
    {
      anchor: 'overtime.record.form.field.hourly_rate',
      group: 'Overtime Record',
      label: 'Hourly Rate',
      required: true,
      meaning: 'The employee’s normal pay for one hour, before the multiplier.',
      format: 'Zero or more.',
    },
  ],
  flows: [
    {
      id: 'add-type',
      title: 'Add an overtime type',
      steps: [
        {
          anchor: 'overtime.type.filter.company',
          title: 'Choose the company',
          text: 'On the **Overtime Type** tab, choose the company.',
        },
        {
          anchor: 'overtime.type.filters.create',
          title: 'Open the form',
          text: 'Click **Add Overtime Type**.',
          next: 'click',
        },
        {
          anchor: 'overtime.type.form.field.overtime_name',
          title: 'Name it',
          text: 'Type the **Overtime Name**.',
          fill: 'Regular Overtime',
        },
        {
          anchor: 'overtime.type.form.field.rate_multiplier',
          title: 'Set the multiplier',
          text: 'Choose the **Calculation Type** and enter the **Rate Multiplier**.',
          fill: '1.50',
        },
        {
          anchor: 'overtime.type.form.submit',
          title: 'Save',
          text: 'Click **Create**.',
          result: 'The type is listed and can be chosen on overtime records.',
        },
      ],
    },
    {
      id: 'add-record',
      title: 'Record overtime for an employee',
      summary: 'Needs an overtime type and a pay period.',
      steps: [
        {
          anchor: 'overtime.tab.record',
          title: 'Open the tab',
          text: 'Open **Overtime Record**.',
          next: 'click',
        },
        {
          anchor: 'overtime.record.filters.create',
          title: 'Open the form',
          text: 'Choose the company, then click **Add Overtime Record**.',
          next: 'click',
        },
        {
          anchor: 'overtime.record.form.field.employee',
          title: 'Choose the employee',
          text: 'Search for the person in **Employee**, then pick the **Overtime Type** and **Pay Period**.',
        },
        {
          anchor: 'overtime.record.form.field.hours_worked',
          title: 'Enter hours and rate',
          text: 'Set the **Overtime Date**, the **Hours Worked** and the **Hourly Rate**.',
          fill: '2',
        },
        {
          anchor: 'overtime.record.form.submit',
          title: 'Save',
          text: 'Click **Create**.',
          result: 'The record is Pending Approval. An approver then opens it to approve or reject.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'types',
      title: 'Overtime Management — Overtime Type',
      caption: 'Choose a company to see its overtime types.',
    },
    {
      id: 'type-form',
      title: 'Add Overtime Type',
      open: ['overtime.type.filters.create'],
    },
    {
      id: 'records',
      title: 'Overtime Management — Overtime Record',
      open: ['overtime.tab.record'],
    },
    {
      id: 'record-form',
      title: 'Add Overtime Record',
      open: ['overtime.tab.record', 'overtime.record.filters.create'],
    },
  ],
  mask: [
    'overtime.record.list',
    'overtime.record.form.field.employee',
    'overtime.record.form.field.hourly_rate',
  ],
  faqs: [
    {
      q: 'Why is there no Add button?',
      a: 'Your account does not have the create permission for this tab. Ask an administrator to grant it if you need to add entries.',
    },
    {
      q: 'The attendance record shows overtime hours but there is no overtime record.',
      a: 'Records are created only when **Overtime Enabled** is on and an open pay period covers that day. Open a pay period, or add the record yourself.',
    },
    {
      q: 'Why is the rate of an automatic record 0?',
      a: 'Attendance does not know pay rates. Edit the record and enter the **Hourly Rate** before approving, or it pays nothing.',
    },
    {
      q: 'Why can’t I edit or delete a record?',
      a: 'A paid record cannot be edited, and an approved or paid record cannot be deleted.',
    },
    {
      q: 'Why was my overtime not in the pay run?',
      a: 'Only approved records of the pay run’s period are included. Check the record is Approved and has the right **Pay Period**.',
    },
  ],
  related: ['overtime/detail', 'attendance-settings', 'holiday', 'record-attendance'],
})
