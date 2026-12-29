import { defineGuide } from '../../schema.js'

/**
 * Employee profile — src/app/(admin)/employees/[employeeId]/
 * Tabs are in components/EmployeeInformationTabs.jsx; only the open tab is on the page.
 */
export default defineGuide({
  key: 'employee/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Profile',
  route: '/employees/{employee}',
  entry: { row: 'employee.list', route: '/employees/employee-list' },
  summary:
    'Everything about one employee. The card on the left is their summary; the panel on the right has nine sections, one open at a time. Each section can be edited in place, and has its own change history.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'The nine sections',
      body: '**Basic Info** (employment and personal details), **Nationality & ID**, **Contact & Address** (with emergency contacts), **Education & Career**, **Bank Details**, **Salary Structure**, **Work Schedule**, **Compliance & Health** (medical and police case) and **Reporting** (who they report to). Use **Switch Section** to move between them.',
    },
    {
      title: 'Editing a section',
      body: 'Click **Edit Info** in the section, change what you need and click **Save**. The change is sent to the “Employee Onboarding” signatories, and the current information stays until they approve. While it waits, a notice at the top of the page says which sections are pending, and those cannot be changed again. **Cancel** discards the changes. A section with nothing recorded shows **Add Info** instead. The button only shows if you are allowed to update employees.',
    },
    {
      title: 'Seeing what changed',
      body: 'Each section has **Audit History** and a history of its own fields, showing who changed what and when. The **Status Change History** at the bottom lists every change of employment status.',
    },
    {
      title: 'Pay',
      body: 'Changing a salary structure or schedule here affects payroll from the date you set. For a new pay period, see **Salary Structures**.',
    },
  ],
  actions: [
    {
      anchor: 'employee/detail.header',
      label: 'Header',
      does: 'Shows the employee’s name and ID. The menu has **Export Payroll** and **Attendance Reports** (if you may export), history and delete.',
    },
    {
      anchor: 'employee/detail.profile',
      label: 'Profile card',
      does: 'The employee’s photo, name, job title, department and key contact details at a glance.',
    },
    {
      anchor: 'employee/detail.photo',
      label: 'Change Photo',
      does: 'Sends a new picture for approval. The current one stays until then. Only shown if you may update employees.',
      permission: 'update',
    },
    {
      anchor: 'employee/detail.tabs',
      label: 'Section panel',
      does: 'The open section of the employee’s record, with its edit and history buttons.',
    },
    {
      anchor: 'employee/detail.switch-section',
      label: 'Switch Section',
      does: 'Opens a list of the nine sections. The open one is highlighted.',
    },
    {
      anchor: 'employee/detail.tab.personal_info',
      label: 'Basic Info',
      does: '**Employment Details** (company, department, designation, locations, status and dates) and **Personal Details** (birth date, gender, parents, marital status).',
    },
    {
      anchor: 'employee/detail.tab.nationality',
      label: 'Nationality & ID',
      does: 'Nationality, National ID, Passport, SSN and Birth Certificate Number, with scanned copies.',
    },
    {
      anchor: 'employee/detail.tab.contact',
      label: 'Contact & Address',
      does: 'Phone numbers, emails, present and permanent address, and emergency contacts.',
    },
    {
      anchor: 'employee/detail.tab.education_career',
      label: 'Education & Career',
      does: 'Highest degree and certificates, and previous employment.',
    },
    {
      anchor: 'employee/detail.tab.bank',
      label: 'Bank Details',
      does: 'The account salary is paid into, and the bank document uploaded when the employee was added.',
    },
    {
      anchor: 'employee/detail.tab.salary',
      label: 'Salary Structure',
      does: 'The salary structure the employee is paid under, with its history. Includes any custom base salary or hourly rate, and the salary document uploaded when the employee was added.',
    },
    {
      anchor: 'employee/detail.tab.schedule',
      label: 'Work Schedule',
      does: 'The work shift the employee follows now, with the history of past shifts.',
    },
    {
      anchor: 'employee/detail.tab.compliance_health',
      label: 'Compliance & Health',
      does: 'Medical conditions and allergies, and police case history.',
    },
    {
      anchor: 'employee/detail.tab.reporting',
      label: 'Reporting',
      does: 'Who the employee reports to and who reports to them. Needs access to **Employee Hierarchy**.',
    },
    {
      anchor: 'employee/detail.status-history',
      label: 'Status Change History',
      does: 'Every change of employment status (for example Active to Resigned), with the date and who made it.',
    },
  ],
  flows: [
    {
      id: 'edit-section',
      title: 'Change an employee’s details',
      steps: [
        {
          anchor: 'employee/detail.switch-section',
          title: 'Open the section',
          text: 'Click **Switch Section** and choose the section that holds what you want to change.',
          next: 'click',
        },
        {
          anchor: 'employee/detail.tabs',
          title: 'Edit and save',
          text: 'Click **Edit Info**, change the fields, then click **Save**.',
          result: 'The change is sent for approval. Once approved it shows here and in the section’s history.',
        },
      ],
    },
    {
      id: 'export-payroll',
      title: 'Export an employee’s payroll',
      steps: [
        {
          anchor: 'employee/detail.header',
          title: 'Open the header menu',
          text: 'Open the menu in the page header and choose **Export Payroll**.',
          result: 'The export form opens.',
        },
      ],
    },
  ],
  screens: [
    { id: 'profile', title: 'The employee profile', caption: 'Summary card on the left, nine sections on the right.' },
  ],
  mask: ['employee/detail.profile', 'employee/detail.tabs', 'employee/detail.header'],
  faqs: [
    {
      q: 'I saved a change but the old value is still there.',
      a: 'It is waiting for approval. The notice at the top of the page links to the request.',
    },
    {
      q: 'Why is there no Edit Info button?',
      a: 'Your role may view but not update employees.',
    },
    {
      q: 'Where do I change the employee’s status?',
      a: 'In **Basic Info**, under **Employment Details**. Once approved, the change is added to **Status Change History**.',
    },
    {
      q: 'Why can’t I see Reporting?',
      a: 'It needs access to **Employee Hierarchy**, which is a separate permission.',
    },
  ],
  related: ['employee', 'onboarding-requests', 'employee-hierarchy', 'employee-salary-structures'],
})
