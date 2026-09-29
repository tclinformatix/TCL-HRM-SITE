'use client'

/**
 * Where a figure on this page opens, and what the destination should already be
 * filtered to.
 *
 * ## Why this is a module and not a string in each card
 *
 * Three of the paths this page used did not exist. `/employees`,
 * `/attendance/attendance-records` and `/employees/employee-work-schedule` are
 * not routes -- the employee list lives under `employee-list`, the attendance
 * register under `record-attendance` (the sidebar labels it "Attendance
 * Records", which is where the wrong guess came from), and work schedules are
 * assigned from `workshifts`. Every one of them 404'd on click, on a page whose
 * whole purpose is to be a junction. Spelled once, they can be wrong once.
 *
 * ## The filters travel with the link
 *
 * A card that says "660 absences" and opens an unfiltered register has handed
 * the reader the same search they started with. The register already reads
 * `company_id`, `location_id`, `department_id`, `status`, `date` and `search`
 * from its own query string -- the same names its filter bar writes -- so the
 * link can arrive pre-filtered and the reader lands on the rows the number was
 * counting.
 *
 * ## The one honest limit
 *
 * The register is a DAY view: it takes `date`, not a range, and there is no URL
 * parameter for one. So a link built from a period figure carries the scope and
 * the status but cannot carry the period, and the register opens on today. That
 * is stated on the card rather than papered over -- `withDate` is how a caller
 * says "this figure IS about one day", and only the today-scoped cards pass it.
 */

export const EMPLOYEE_PAGE = '/employees/employee-list'
export const EMPLOYEE_HIERARCHY = '/employees/employee-hierarchy'
export const SALARY_STRUCTURE_PAGE = '/employees/employee-salary-structures'
export const TERMINATION_PAGE = '/offboarding/employee-termination-management'
export const ATTENDANCE_PAGE = '/attendance/record-attendance'
export const MANUAL_ATTENDANCE_PAGE = '/attendance/manual-attendance'
export const REGULARIZATION_PAGE = '/attendance/employee-regularization'
export const WORKSHIFT_PAGE = '/attendance/workshifts'
export const LEAVE_PAGE = '/leave-management/employee-leave-management'
export const PAYROLL_RUNS_PAGE = '/payroll/payroll-runs'

const query = (params) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([name, value]) => {
    if (value === undefined || value === null || value === '') return
    search.set(name, String(value))
  })
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ''
}

/**
 * The attendance register, scoped and status-filtered.
 *
 * `filters` is the dashboard's own filter object; the names are translated here
 * because the register spells them `company_id` / `location_id` /
 * `department_id`, exactly as `useDependencyDropdowns` writes them.
 *
 * @param {object} [options]
 * @param {object} [options.filters]  the dashboard scope
 * @param {string} [options.status]   an `AttendanceStatus` value
 * @param {string} [options.date]     `YYYY-MM-DD`, only for a one-day figure
 * @param {string} [options.search]   employee name or id
 */
export const attendanceLink = ({ filters = {}, status, date, search } = {}) =>
  `${ATTENDANCE_PAGE}${query({
    company_id: filters.company,
    location_id: filters.location,
    department_id: filters.department,
    status,
    date,
    search,
  })}`

/** The employee list, narrowed to one person or to the dashboard's scope. */
export const employeeLink = ({ filters = {}, search } = {}) =>
  `${EMPLOYEE_PAGE}${query({
    company_id: filters.company,
    location_id: filters.location,
    department_id: filters.department,
    search,
  })}`
