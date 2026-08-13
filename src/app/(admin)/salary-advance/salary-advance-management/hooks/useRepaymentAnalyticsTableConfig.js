import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';

export const useRepaymentAnalyticsTableConfig = ({ is_processed, onView } = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                render: (emp) => (
                    <div>
                        <span className="fw-semibold fs-12.5 d-block">
                            {emp?.employee_full_name}
                        </span>
                        <small className="text-muted font-monospace fs-10">
                            {emp?.employee_id}
                        </small>
                    </div>
                )
            },
            {
                key: 'department_designation',
                label: 'Department / Designation',
                render: (_, record) => {
                    const emp = record.employee;
                    return (
                        <div>
                            <span className="fw-medium text-dark-emphasis fs-12 d-block">
                                {emp?.department || '—'}
                            </span>
                            <small className="text-muted fs-10">
                                {emp?.designation || '—'}
                            </small>
                        </div>
                    );
                }
            },
            {
                key: 'location',
                label: 'Location',
                render: (_, record) => {
                    return (
                        <span className="text-dark fs-12">
                            {record.employee?.location || '—'}
                        </span>
                    );
                }
            },
            {
                key: is_processed ? 'amount_recovered' : 'expected_amount',
                label: is_processed ? 'Amount Recovered' : 'Expected Deduction',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold font-monospace fs-12.5">
                        {formatCurrency(val)}
                    </span>
                )
            },
            {
                key: is_processed ? 'balance_after' : 'remaining_after',
                label: is_processed ? 'Balance After' : 'Remaining Balance',
                align: 'end',
                render: (val) => (
                    <span className="text-muted fw-medium font-monospace fs-12.5">
                        {formatCurrency(val)}
                    </span>
                )
            }
        ],
        [is_processed]
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                onClick: onView,
            }
        ],
        [onView]
    );

    return {
        columns,
        actions
    };
};

export default useRepaymentAnalyticsTableConfig;
