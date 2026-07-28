import React, { useState, useMemo } from 'react';
import { Card, CardBody, CardHeader, Row, Col } from 'react-bootstrap';
import TableSearch from '@/components/table/TableSearch';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import TableView from '@/components/table/TableView';
import StatusBadge from '@/components/ui/StatusBadge';

const PayPeriodStatistics = ({ statistics, loading }) => {
    if (loading) {
        return (
            <Card className="border shadow-none mb-4 bg-white" style={{ borderRadius: '8px' }}>
                <CardBody className="d-flex justify-content-center align-items-center py-4">
                    <div className="spinner-border text-primary spinner-border-sm" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <span className="ms-2 text-muted fw-medium fs-13">Loading pay period statistics...</span>
                </CardBody>
            </Card>
        );
    }

    if (!statistics) return null;

    const { pay_period, is_processed, entries = [], total = 0, total_remaining = 0 } = statistics;

    const [searchTerm, setSearchTerm] = useState('');

    const filteredEntries = useMemo(() => {
        if (!searchTerm.trim()) return entries;
        const term = searchTerm.toLowerCase();
        return entries.filter((entry) => {
            const empName = entry?.employee?.employee_full_name?.toLowerCase() || '';
            const empId = entry?.employee?.employee_id?.toLowerCase() || '';
            const dept = entry?.employee?.department?.toLowerCase() || '';
            const desig = entry?.employee?.designation?.toLowerCase() || '';
            return empName.includes(term) || empId.includes(term) || dept.includes(term) || desig.includes(term);
        });
    }, [entries, searchTerm]);

    const footerCells = useMemo(() => {
        return [
            {
                content: <span className="fw-semibold text-dark fs-12.5">Total</span>,
                colSpan: 3,
                align: 'start'
            },
            {
                content: (
                    <span className="fw-bold text-dark font-monospace fs-12.5">
                        {formatCurrency(total)}
                    </span>
                ),
                align: 'end'
            },
            {
                content: (
                    <span className="fw-bold text-dark font-monospace fs-12.5">
                        {formatCurrency(total_remaining)}
                    </span>
                ),
                align: 'end'
            }
        ];
    }, [total, total_remaining]);

    // Define table columns dynamically based on processing state
    const tableColumns = [
        {
            key: 'employee',
            label: 'Employee',
            render: (emp) => (
                <div>
                    <span className="fw-semibold text-dark fs-12.5 d-block">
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
            key: is_processed ? 'amount_recovered' : 'expected_amount',
            label: is_processed ? 'Amount Recovered' : 'Expected Deduction',
            align: 'end',
            render: (val) => (
                <span className="fw-bold text-dark font-monospace fs-12.5">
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
    ];

    return (
        <Card className="border shadow-none mb-4 bg-white" style={{ borderRadius: '8px' }}>
            <CardHeader className="bg-light py-2.5 d-flex align-items-center justify-content-between border-bottom-0">
                <div className="d-flex align-items-center gap-2">
                    <div className="bg-success bg-opacity-10 text-success rounded-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                        <IconifyIcon icon="solar:calculator-bold-duotone" className="fs-18 text-success" />
                    </div>
                    <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <h6 className="mb-0 fw-bold text-dark fs-13">
                                Repayment Analytics for {pay_period?.name || 'Selected Period'}
                            </h6>
                            <StatusBadge value={is_processed ? 'processed' : 'unprocessed'} />
                        </div>
                        <small className="text-muted fs-11">
                            {pay_period?.start_date} to {pay_period?.end_date}
                        </small>
                    </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <TableSearch
                        value={searchTerm}
                        onChange={setSearchTerm}
                        placeholder="Search employee..."
                    />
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

                <div className="border rounded bg-white overflow-hidden">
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
                    />
                </div>
            </CardBody>
        </Card>
    );
};

export default PayPeriodStatistics;
