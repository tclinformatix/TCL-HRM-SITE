/**
 * Shared section config builders for CrudDetailsPage / DetailsGrid across HRM modules.
 */

/**
 * Builds the standard "Employee Profile" DetailsCard section config from an entity's
 * nested `employee_details` (or flat record fallbacks).
 *
 * @param {object} details - Record object containing `employee_details` or flat employee attributes
 * @param {object} [options]
 */
export function buildEmployeeProfileSection(
  details = {},
  {
    title = 'Employee Profile',
    titleIcon = 'solar:user-id-broken',
    xl = 6,
    lg = 6,
    md = 12,
    includeLocation = false,
    hideEmptyOptional = true,
    extraFields = [],
  } = {}
) {
  const employee =
    details?.employee_details || details?.employee_information || details?.employee || {};

  const fullName =
    employee.employee_full_name || details?.employee_full_name || details?.employee_name || null;
  const employeeCode =
    employee.employee_id ||
    (typeof details?.employee === 'string' ? details.employee : null) ||
    details?.employee_id ||
    null;
  const companyName = employee.company_name || details?.company_name || null;
  const department = employee.department || employee.department_name || details?.department_name || null;
  const designation = employee.designation || employee.designation_name || details?.designation_name || null;
  const location = employee.location || employee.working_location || details?.working_location || null;

  const fields = [
    {
      label: 'Employee Full Name',
      value: fullName,
      xl: 12,
      lg: 12,
      md: 12,
    },
    {
      label: 'Employee ID',
      value: employeeCode,
      type: 'code',
      xl: 6,
      lg: 6,
      md: 6,
    },
    {
      label: 'Company',
      value: companyName,
      ...(hideEmptyOptional ? { hidden: !companyName } : {}),
      xl: 6,
      lg: 6,
      md: 6,
    },
    {
      label: 'Department',
      value: department,
      ...(hideEmptyOptional ? { hidden: !department } : {}),
      xl: 6,
      lg: 6,
      md: 6,
    },
    {
      label: 'Designation',
      value: designation,
      ...(hideEmptyOptional ? { hidden: !designation } : {}),
      xl: 6,
      lg: 6,
      md: 6,
    },
    ...(includeLocation
      ? [
          {
            label: 'Location',
            value: location,
            ...(hideEmptyOptional ? { hidden: !location } : {}),
            xl: 6,
            lg: 6,
            md: 6,
          },
        ]
      : []),
    ...extraFields,
  ];

  return {
    title,
    titleIcon,
    xl,
    lg,
    md,
    fields,
  };
}
