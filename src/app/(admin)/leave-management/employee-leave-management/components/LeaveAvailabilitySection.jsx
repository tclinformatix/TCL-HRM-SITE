'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Badge } from 'react-bootstrap';

import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const days = (value) => `${value ?? 0} ${value === 1 ? 'Day' : 'Days'}`;

/**
 * Current-year figures for each active leave type the employee holds.
 * `refreshKey` re-fetches after the request is edited or acted on.
 */
const LeaveAvailabilitySection = ({ leaveId, refreshKey }) => {
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ year: null, results: [] });

    useEffect(() => {
        if (!leaveId) return;
        let cancelled = false;
        setLoading(true);
        leaveManagementApi
            .getLeaveAvailability(leaveId)
            .then((res) => {
                if (!cancelled) setData(res || { year: null, results: [] });
            })
            .catch((err) => {
                if (cancelled) return;
                showToast(err.message || 'Failed to load leave availability.', 'danger');
                setData({ year: null, results: [] });
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [leaveId, refreshKey]);

    const rows = useMemo(
        () => (Array.isArray(data?.results) ? data.results : []).map((row) => ({ ...row, id: row.leave_policy_id })),
        [data]
    );

    const columns = useMemo(() => [
        {
            key: 'leave_type',
            label: 'Leave Type',
            render: (val) => (
                <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle px-2 py-1 fs-12 fw-medium">
                    {val || '—'}
                </Badge>
            ),
        },
        {
            key: 'total_days',
            label: 'Total',
            align: 'center',
            render: (val) => (
                <span className="badge bg-light text-dark border px-2 py-1 fs-12 fw-semibold font-monospace">{days(val)}</span>
            ),
        },
        {
            key: 'availed_days',
            label: 'Availed Days',
            align: 'center',
            render: (val) => <span className="font-monospace fs-12 fw-semibold text-danger">{days(val)}</span>,
        },
        {
            key: 'pending_days',
            label: 'Pending Days',
            align: 'center',
            render: (val) => <span className="font-monospace fs-12 fw-semibold text-warning">{days(val)}</span>,
        },
        {
            key: 'available_days',
            label: 'Available Days',
            align: 'center',
            render: (val) => (
                <Badge
                    bg="success"
                    className="bg-opacity-10 text-success border border-success border-opacity-25 px-2.5 py-1 fw-bold fs-12"
                >
                    {days(val)}
                </Badge>
            ),
        },
    ], []);

    // Totals row: the serial, leave type and policy total columns share the label cell,
    // since policy totals of different leave types do not add up to anything meaningful.
    const footerCells = useMemo(() => {
        const sum = (key) => Math.round(rows.reduce((total, row) => total + (Number(row[key]) || 0), 0) * 100) / 100;
        return [
            { content: <span className="fw-bold text-dark fs-13">Total</span>, colSpan: 3 },
            { content: <span className="font-monospace fs-12 fw-bold text-danger">{days(sum('availed_days'))}</span>, align: 'center' },
            { content: <span className="font-monospace fs-12 fw-bold text-warning">{days(sum('pending_days'))}</span>, align: 'center' },
            { content: <span className="font-monospace fs-12 fw-bold text-success">{days(sum('available_days'))}</span>, align: 'center' },
        ];
    }, [rows]);

    return (
        <SmartTableSection
            data={rows}
            columns={columns}
            footerCells={footerCells}
            tableLoading={loading}
            emptyText="No active leave balances for this year."
            title={data?.year ? `Availability (${data.year})` : 'Availability'}
            titleIcon="solar:calendar-mark-broken"
            guideId="employee-leave-management/detail.availability"
            className="mb-0"
        />
    );
};

export default LeaveAvailabilitySection;
