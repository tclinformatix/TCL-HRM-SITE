'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from 'react-bootstrap';

import SmartTableSection from '@/components/table/SmartTableSection';
import StatusBadge from '@/components/ui/StatusBadge';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import formatDate from '@/utils/formatDate';
import { showToast } from '@/utils/toast';
import { guideAnchor } from '@/guidance/anchor';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const LIST_URL = '/leave-management/employee-leave-management';
const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 7 }, (_, i) => CURRENT_YEAR + 1 - i).map((y) => ({ label: String(y), value: y }));

/**
 * The employee's other leave requests (the open one excluded), newest start date first.
 */
const LeaveHistorySection = ({ leaveId, companyId }) => {
    const router = useRouter();
    const [year, setYear] = useState(CURRENT_YEAR);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ results: [], count: 0, total_pages: 1, current_page: 1, next: null, previous: null });

    const loadHistory = useCallback(async () => {
        if (!leaveId) return;
        setLoading(true);
        try {
            const res = await leaveManagementApi.getLeaveHistory(leaveId, { year, page, pageSize });
            setData(res || {});
        } catch (err) {
            showToast(err.message || 'Failed to load leave history.', 'danger');
            setData({ results: [], count: 0, total_pages: 1, current_page: 1 });
        } finally {
            setLoading(false);
        }
    }, [leaveId, year, page, pageSize]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    // Opening another request from the history reuses this page; start over for it.
    useEffect(() => {
        setYear(CURRENT_YEAR);
        setPage(1);
    }, [leaveId]);

    const leaveHref = useCallback(
        (id) => `${LIST_URL}/${id}${companyId ? `?company_id=${companyId}` : ''}`,
        [companyId]
    );
    const rows = Array.isArray(data?.results) ? data.results : [];

    const pagination = useMemo(() => ({
        currentPage: data?.current_page ?? page,
        totalPage: Math.max(1, data?.total_pages ?? 1),
        previousPage: data?.previous,
        nextPage: data?.next,
        totalRecords: data?.count ?? 0,
    }), [data, page]);

    const columns = useMemo(() => [
        {
            key: 'leave_type',
            label: 'Leave Type',
            render: (val, row) => (
                <Link href={leaveHref(row.id)} className="text-decoration-none">
                    <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle px-2 py-1 fs-12 fw-medium">
                        {val || '—'}
                    </Badge>
                </Link>
            ),
        },
        {
            key: 'leave_start_date',
            label: 'Start Date',
            render: (val) => <span className="fw-medium text-dark fs-13">{formatDate(val, '—')}</span>,
        },
        {
            key: 'leave_end_date',
            label: 'End Date',
            render: (val) => <span className="fw-medium text-dark fs-13">{formatDate(val, '—')}</span>,
        },
        {
            key: 'leave_days',
            label: 'Days',
            align: 'center',
            render: (val) => (
                <span className="badge bg-light text-dark border px-2 py-1 fs-12 fw-semibold font-monospace">
                    {val ?? 0} {val === 1 ? 'Day' : 'Days'}
                </span>
            ),
        },
        {
            key: 'status',
            label: 'Status',
            align: 'center',
            render: (val) => <StatusBadge value={val} />,
        },
    ], [leaveHref]);

    return (
        <SmartTableSection
            data={rows}
            columns={columns}
            pagination={pagination}
            tableLoading={loading}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
            }}
            onPageChange={setPage}
            onRowClick={(row) => router.push(leaveHref(row.id))}
            emptyText={`No other leave requests in ${year}.`}
            title="Leave History"
            titleIcon="solar:history-broken"
            guideId="employee-leave-management/detail.history"
            className="mb-0"
            searchActions={
                <div className="d-flex align-items-center gap-2" {...guideAnchor('employee-leave-management/detail.history.year')}>
                    <span className="text-muted fs-12">Year</span>
                    <UniversalSearchableDropdown
                        size="sm"
                        style={{ width: '100px' }}
                        options={YEAR_OPTIONS}
                        value={year}
                        onChange={(e) => {
                            setYear(Number(e.target.value) || CURRENT_YEAR);
                            setPage(1);
                        }}
                        showIcon={false}
                        searchable={false}
                        isClearable={false}
                    />
                </div>
            }
        />
    );
};

export default LeaveHistorySection;
