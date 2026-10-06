import { useMemo } from 'react';
import { Form } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';

/**
 * Table configuration hook for Exempted Employees table on Details Page.
 *
 * @param {Object} params
 * @param {Array} params.selectedEmployeeIds - Currently selected employee IDs.
 * @param {Function} params.onToggleSelectRow - Handler for toggling single employee checkbox.
 * @param {Function} params.onToggleSelectAll - Handler for toggling select all checkbox.
 * @param {boolean} params.allRowsSelected - Boolean indicating if all visible rows are selected.
 * @param {boolean} params.canUpdate - Permission flag indicating if update/removal is allowed.
 * @param {Function} params.onRemove - Handler when remove icon button is clicked.
 */
export const useExemptEmployeesTableConfig = ({
    selectedEmployeeIds = [],
    onToggleSelectRow,
    onToggleSelectAll,
    allRowsSelected = false,
    canUpdate = false,
    onRemove,
} = {}) => {
    const columns = useMemo(() => {
        const cols = [];

        // 1. Selection Checkbox Column
        if (canUpdate) {
            cols.push({
                key: 'selection',
                width: '40px',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                headerRender: () => (
                    <Form.Check
                        type="checkbox"
                        checked={allRowsSelected}
                        onChange={onToggleSelectAll}
                        title="Select All"
                    />
                ),
                render: (_, emp) => {
                    const empId = String(emp.employee_id);
                    const isSelected = selectedEmployeeIds.includes(empId);
                    return (
                        <Form.Check
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggleSelectRow?.(empId)}
                        />
                    );
                },
            });
        }

        // 2. Serial Number Column
        cols.push({
            key: 'serial',
            label: '#',
            width: '50px',
            align: 'center',
            headerClassName: 'text-center',
            className: 'text-center text-muted fs-12',
            render: (_, __, index) => index + 1,
        });

        // 3. Employee ID Column
        cols.push({
            key: 'employee_id',
            label: 'Employee ID',
            width: '180px',
            headerClassName: 'text-start',
            className: 'text-start font-monospace fw-medium text-dark fs-12',
            render: (value, emp) => value || emp?.employee_id || '—',
        });

        // 4. Employee Name Column
        cols.push({
            key: 'employee_name',
            label: 'Employee Name',
            headerClassName: 'text-start',
            className: 'text-start fw-medium text-body fs-13',
            render: (_, emp) =>
                emp?.employee_full_name || emp?.full_name || emp?.name || '—',
        });

        // 5. Status Badge Column
        cols.push({
            key: 'status',
            label: 'Status',
            width: '140px',
            align: 'center',
            headerClassName: 'text-center',
            className: 'text-center',
            render: () => (
                <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-0.5 fs-11 rounded-pill">
                    Exempted
                </span>
            ),
        });

        // 6. Action Column (Remove individual exemption)
        if (canUpdate) {
            cols.push({
                key: 'actions',
                label: 'Action',
                width: '100px',
                align: 'end',
                headerClassName: 'text-end pe-3',
                className: 'text-end pe-3',
                render: (_, emp) => (
                    <AppButton
                        size="sm"
                        variant="ghost-danger"
                        className="btn-icon p-1 text-danger border-0"
                        icon="solar:trash-bin-minimalistic-broken"
                        title="Remove Exemption"
                        onClick={() => onRemove?.(emp)}
                    />
                ),
            });
        }

        return cols;
    }, [
        canUpdate,
        allRowsSelected,
        onToggleSelectAll,
        selectedEmployeeIds,
        onToggleSelectRow,
        onRemove,
    ]);

    return { columns };
};

export default useExemptEmployeesTableConfig;
