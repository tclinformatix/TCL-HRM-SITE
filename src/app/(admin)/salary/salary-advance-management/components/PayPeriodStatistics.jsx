import React, { useState, useMemo } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import TableSearch from '@/components/table/TableSearch';
import TableView from '@/components/table/TableView';
import { formatCurrency, StatusBadge, GlobalDropdown, IconifyIcon } from '@/core';
import { useRepaymentAnalyticsTableConfig } from '../hooks/useRepaymentAnalyticsTableConfig';

const PayPeriodStatistics = ({ statistics, loading, error = null, onRetry = null, onView, onClose }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');

    const { pay_period, is_processed, entries = [] } = statistics || {};

    const locationOptions = useMemo(() => {
        const locations = new Set();
        entries.forEach((entry) => {
            const loc = entry?.employee?.location;
            if (loc) {
                locations.add(loc);
            }
        });
        return Array.from(locations).sort().map((loc) => ({
            value: loc,
            label: loc,
        }));
    }, [entries]);

    const filteredEntries = useMemo(() => {
        let result = entries;

        if (selectedLocation) {
            result = result.filter((entry) => entry?.employee?.location === selectedLocation);
        }

        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();
            result = result.filter((entry) => {
                const empName = entry?.employee?.employee_full_name?.toLowerCase() || '';
                const empId = entry?.employee?.employee_id?.toLowerCase() || '';
                const dept = entry?.employee?.department?.toLowerCase() || '';
                const desig = entry?.employee?.designation?.toLowerCase() || '';
                return empName.includes(term) || empId.includes(term) || dept.includes(term) || desig.includes(term);
            });
        }

        return result;
    }, [entries, searchTerm, selectedLocation]);

    const filteredTotal = useMemo(() => {
        const amountKey = is_processed ? 'amount_recovered' : 'expected_amount';
        return filteredEntries.reduce((sum, entry) => sum + Number(entry?.[amountKey] || 0), 0);
    }, [filteredEntries, is_processed]);

    const filteredTotalRemaining = useMemo(() => {
        const remainingKey = is_processed ? 'balance_after' : 'remaining_after';
        return filteredEntries.reduce((sum, entry) => sum + Number(entry?.[remainingKey] || 0), 0);
    }, [filteredEntries, is_processed]);

    const footerCells = useMemo(() => {
        return [
            {
                content: <span className="fw-semibold fs-12.5">Total</span>,
                colSpan: 4,
                align: 'start'
            },
            {
                content: (
                    <span className="fw-bold font-monospace fs-12.5">
                        {formatCurrency(filteredTotal)}
                    </span>
                ),
                align: 'end'
            },
            {
                content: (
                    <span className="fw-bold font-monospace fs-12.5">
                        {formatCurrency(filteredTotalRemaining)}
                    </span>
                ),
                align: 'end'
            }
        ];
    }, [filteredTotal, filteredTotalRemaining]);

    const { columns: tableColumns } = useRepaymentAnalyticsTableConfig({ is_processed, onView });

    if (loading) {
        return (
            <Card className="border shadow-none mb-4" style={{ borderRadius: '8px' }}>
                <CardBody className="d-flex justify-content-center align-items-center py-4">
                    <div className="spinner-border text-primary spinner-border-sm" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <span className="ms-2 text-muted fw-medium fs-13">Loading pay period statistics...</span>
                </CardBody>
            </Card>
        );
    }

    if (error) {
        return (
            <Card className="border border-danger-subtle shadow-none mb-4" style={{ borderRadius: '8px' }}>
                <CardBody className="d-flex flex-wrap justify-content-between align-items-center gap-3 py-3">
                    <div className="d-flex align-items-center gap-2 text-danger">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-20 flex-shrink-0" />
                        <div>
                            <div className="fw-semibold fs-13">Could not load pay period statistics</div>
                            <small className="text-muted">
                                {typeof error === 'string' ? error : 'Failed to load statistics for the selected filters.'}
                            </small>
                        </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        {onRetry && (
                            <button
                                type="button"
                                className="btn btn-sm btn-soft-danger d-inline-flex align-items-center gap-1"
                                onClick={onRetry}
                            >
                                <IconifyIcon icon="solar:refresh-broken" className="fs-15" />
                                Retry
                            </button>
                        )}
                        {onClose && (
                            <button
                                type="button"
                                className="btn btn-link p-1 text-muted hover-danger text-decoration-none d-flex align-items-center"
                                onClick={onClose}
                                title="Close Analytics"
                            >
                                <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                            </button>
                        )}
                    </div>
                </CardBody>
            </Card>
        );
    }

    if (!statistics) return null;

    return (
        <Card className="border shadow-none mb-4" style={{ borderRadius: '8px' }}>
            <CardHeader className="bg-light py-2.5 d-flex align-items-center justify-content-between border-bottom-0">
                <div className="d-flex align-items-center gap-2">
                    <div className="bg-success bg-opacity-10 text-success rounded-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                        <IconifyIcon icon="solar:calculator-bold-duotone" className="fs-18 text-success" />
                    </div>
                    <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <h6 className="mb-0 fw-bold fs-13">
                                Repayment Analytics for {pay_period?.name || 'Selected Period'}
                            </h6>
                            <StatusBadge value={is_processed ? 'processed' : 'unprocessed'} />
                        </div>
                        <small className="text-muted fs-11">
                            {pay_period?.start_date} to {pay_period?.end_date}
                        </small>
                    </div>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap w-100 w-sm-auto justify-content-start justify-content-sm-end">
                    {locationOptions.length > 0 && (
                        <div style={{ width: '220px' }}>
                            <GlobalDropdown
                                placeholder="All Locations"
                                options={locationOptions}
                                value={selectedLocation}
                                onChange={setSelectedLocation}
                                showLabel={false}
                                label={false}
                                compact={true}
                                isClearable={true}
                            />
                        </div>
                    )}
                    <TableSearch
                        value={searchTerm}
                        onChange={setSearchTerm}
                        placeholder="Search employee..."
                    />
                    {onClose && (
                        <button
                            type="button"
                            className="btn btn-link p-1 text-muted hover-danger text-decoration-none d-flex align-items-center ms-1"
                            onClick={onClose}
                            title="Close Analytics"
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                        </button>
                    )}
                </div>
            </CardHeader>
            <CardBody className="p-3">
                {searchTerm && (
                    <div className="mb-2">
                        <span className="text-muted fs-12 fw-medium">
                            Showing {filteredEntries.length} of {entries.length} active advances
                        </span>
                    </div>
                )}

                <div className="border rounded overflow-hidden">
                    <TableView
                        data={filteredEntries}
                        columns={tableColumns}
                        actions={[]}
                        loading={false}
                        emptyText="No matching advances scheduled for recovery."
                        showSerial={true}
                        striped={false}
                        bordered={true}
                        footerCells={footerCells}
                        wrapperStyle={{ maxHeight: '350px', overflowY: 'auto' }}
                        onRowClick={onView}
                        getRowUrl={(row) => row?.id ? `/salary/salary-advance-management/${row.id}` : null}
                    />
                </div>
            </CardBody>
        </Card>
    );
};

export default PayPeriodStatistics;
