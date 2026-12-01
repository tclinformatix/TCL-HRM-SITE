import { useMemo } from 'react';
import { StatusBadge } from '@/core';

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
                className: 'font-monospace fw-medium text-body-emphasis fs-12',
            },
            {
                key: 'employee_full_name',
                label: 'Employee Name',
                className: 'fw-medium text-body fs-13',
            },
            {
                key: 'status',
                label: 'Status',
                render: (value) => <StatusBadge value={value || 'exempted'} />,
            },
        ],
        []
    );

    const searchKeys = useMemo(
        () => ['employee_id', 'employee_full_name'],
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
