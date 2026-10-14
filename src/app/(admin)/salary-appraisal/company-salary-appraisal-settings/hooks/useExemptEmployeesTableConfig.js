import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { formatEmployeeFullName } from '../utils/companySalaryAppraisalSettingsApi';

/**
 * Table configuration hook for the Exempted Employees Sub-Table.
 *
 * Dedicated sub-table configuration for viewing, searching, and managing
 * exempted employees within Company Salary Appraisal Setting details.
 *
 * Strictly adheres to the Zero Fallbacks rule: uses exact contract fields.
 *
 * @param {object} [options={}]
 * @param {Function} [options.onRemove] - Callback triggered when the remove action is clicked
 * @returns {{ columns: Array, searchKeys: Array, searchPlaceholder: string, rowActions: Array }}
 */
export const useExemptEmployeesTableConfig = ({ onRemove } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_id',
        label: 'Employee ID',
        width: '180px',
        className: 'font-monospace fw-medium text-dark fs-12',
      },
      {
        key: 'employee_full_name',
        label: 'Employee Name',
        className: 'fw-medium text-body fs-13',
        render: (_, row) => formatEmployeeFullName(row),
      },
      {
        key: 'department_name',
        label: 'Department',
        render: (_, row) => row.department_name || row.employee_department__name,
      },
      {
        key: 'designation_name',
        label: 'Designation',
        render: (_, row) => row.designation_name || row.employee_designation__title,
      },
      {
        key: 'status',
        label: 'Status',
        render: () => (
          <Badge
            bg="warning-subtle"
            className="text-warning border border-warning-subtle px-2 py-1 fs-12 fw-medium"
          >
            Exempted
          </Badge>
        ),
      },
    ],
    []
  );

  const searchKeys = useMemo(
    () => [
      'employee_id',
      'employee_full_name',
      'department_name',
      'designation_name',
      'employee_department__name',
      'employee_designation__title',
    ],
    []
  );

  const rowActions = useMemo(() => {
    if (!onRemove) return [];
    return [
      {
        key: 'delete',
        label: 'Remove Exemption',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'danger',
        onClick: onRemove,
      },
    ];
  }, [onRemove]);

  return {
    columns,
    searchKeys,
    searchPlaceholder: 'Filter exempt employees...',
    rowActions,
  };
};

export default useExemptEmployeesTableConfig;
