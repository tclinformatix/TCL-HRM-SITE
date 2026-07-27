import React from 'react';
import { Card, CardBody, CardHeader, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import TableView from '@/components/table/TableView';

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

    const { pay_period, is_processed, entries = [], total = 0 } = statistics;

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
                        <h6 className="mb-0 fw-bold text-dark fs-13">
                            Repayment Analytics for {pay_period?.name || 'Selected Period'}
                        </h6>
                        <small className="text-muted fs-11">
                            {pay_period?.start_date} to {pay_period?.end_date}
                        </small>
                    </div>
                </div>
                <span className={`badge bg-${is_processed ? 'success' : 'warning'} bg-opacity-10 text-${is_processed ? 'success' : 'warning'} fw-semibold fs-11 px-2.5 py-1 rounded-pill`}>
                    {is_processed ? 'Processed' : 'Unprocessed'}
                </span>
            </CardHeader>
            <CardBody className="p-3">
                <Row className="g-3">
                    {/* Left Column: Summary Card */}
                    <Col lg={3} md={4} sm={12}>
                        <div className="bg-light bg-opacity-40 rounded-3 p-4 h-100 d-flex flex-column justify-content-center align-items-center text-center border border-light-subtle shadow-sm" style={{ borderRadius: '8px' }}>
                            <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '52px', height: '52px' }}>
                                <IconifyIcon icon="solar:hand-money-bold-duotone" className="fs-26 text-success" />
                            </div>
                            <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase tracking-wider">Expected Recovery</span>
                            <h3 className="mb-2 text-success fw-bold font-monospace fs-20">
                                {formatCurrency(total)}
                            </h3>
                            <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-10 mt-1 fs-11 px-3 py-1.5 fw-semibold rounded-pill">
                                {entries.length} Active Advances
                            </span>
                        </div>
                    </Col>
                    
                    {/* Right Column: Table List */}
                    <Col lg={9} md={8} sm={12}>
                        <div className="border rounded bg-white overflow-hidden h-100">
                            <TableView
                                data={entries}
                                columns={tableColumns}
                                actions={[]}
                                loading={false}
                                emptyText="No advances scheduled for recovery in this period."
                                showSerial={true}
                                striped={false}
                                bordered={true}
                            />
                        </div>
                    </Col>
                </Row>
            </CardBody>
        </Card>
    );
};

export default PayPeriodStatistics;
