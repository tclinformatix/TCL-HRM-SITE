import React from 'react';
import { Row, Col, Card, CardBody, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const SalaryAdvanceStatistics = ({ statistics, loading }) => {
    if (loading) {
        return (
            <Card className="border-0 bg-light shadow-sm mb-4" style={{ borderRadius: '8px' }}>
                <CardBody className="d-flex justify-content-center align-items-center py-4">
                    <div className="spinner-border text-primary spinner-border-sm" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <span className="ms-2 text-muted fw-medium fs-13">Loading statistics...</span>
                </CardBody>
            </Card>
        );
    }

    if (!statistics) return null;

    const totals = statistics.totals || {
        total_advance_taken: 0,
        total_recovered: 0,
        total_outstanding: 0,
    };

    const statusBreakdown = statistics.status_breakdown || [];

    const totalTaken = totals.total_advance_taken || 0;
    const totalRecovered = totals.total_recovered || 0;
    const totalOutstanding = totals.total_outstanding || 0;

    const totalRequests = statusBreakdown.reduce((sum, item) => sum + (item.count || 0), 0);

    const recoveredPercent = totalTaken > 0 ? (totalRecovered / totalTaken) * 100 : 0;
    const outstandingPercent = totalTaken > 0 ? (totalOutstanding / totalTaken) * 100 : 0;

    const getStatusConfig = (status) => {
        switch (status) {
            case 'PENDING':
                return { color: 'warning', icon: 'solar:clock-circle-broken' };
            case 'APPROVED':
                return { color: 'info', icon: 'solar:check-circle-broken' };
            case 'PAID':
                return { color: 'success', icon: 'solar:dollar-minimalistic-broken' };
            case 'RECOVERED':
                return { color: 'primary', icon: 'solar:refresh-circle-broken' };
            case 'REJECTED':
                return { color: 'danger', icon: 'solar:close-circle-broken' };
            case 'CANCELLED':
            default:
                return { color: 'secondary', icon: 'solar:ban-broken' };
        }
    };

    return (
        <div className="mb-4">
            {/* Top Row: Primary Financial Cards */}
            <Row className="g-3 mb-3">
                {/* 1. Total Taken */}
                <Col md={3} sm={6}>
                    <Card className="border-0 bg-primary bg-opacity-10 h-100" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <IconifyIcon icon="solar:bill-list-broken" className="text-primary fs-24 mb-2" />
                            <h4 className="mb-1 text-primary fw-bold font-monospace">
                                {formatCurrency(totalTaken)}
                            </h4>
                            <p className="text-muted mb-0 fs-12">Total Taken ({totalRequests} reqs)</p>
                        </CardBody>
                    </Card>
                </Col>

                {/* 2. Total Recovered */}
                <Col md={3} sm={6}>
                    <Card className="border-0 bg-success bg-opacity-10 h-100" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                            <h4 className="mb-1 text-success fw-bold font-monospace">
                                {formatCurrency(totalRecovered)}
                            </h4>
                            <p className="text-muted mb-0 fs-12">Total Recovered</p>
                        </CardBody>
                    </Card>
                </Col>

                {/* 3. Total Outstanding */}
                <Col md={3} sm={6}>
                    <Card className="border-0 bg-danger bg-opacity-10 h-100" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <IconifyIcon icon="solar:wallet-money-broken" className="text-danger fs-24 mb-2" />
                            <h4 className="mb-1 text-danger fw-bold font-monospace">
                                {formatCurrency(totalOutstanding)}
                            </h4>
                            <p className="text-muted mb-0 fs-12">Total Outstanding</p>
                        </CardBody>
                    </Card>
                </Col>

                {/* 4. Recovery Rate */}
                <Col md={3} sm={6}>
                    <Card className="border-0 bg-info bg-opacity-10 h-100" style={{ borderRadius: '8px' }}>
                        <CardBody className="text-center p-3 d-flex flex-column justify-content-center align-items-center">
                            <IconifyIcon icon="solar:chart-broken" className="text-info fs-24 mb-2" />
                            <h4 className="mb-1 text-info fw-bold font-monospace">
                                {recoveredPercent.toFixed(1)}%
                            </h4>
                            <p className="text-muted mb-0 fs-12">Recovery Rate</p>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Bottom Row: Status Breakdown Cards */}
            {statusBreakdown.length > 0 && (
                <div className="mt-4">
                    <div className="d-flex align-items-center mb-3">
                        <IconifyIcon icon="solar:chart-square-broken" className="text-secondary fs-18 me-2" />
                        <span className="fw-bold text-dark fs-13" style={{ letterSpacing: '0.03em' }}>STATUS PIPELINE BREAKDOWN</span>
                    </div>

                    <Row className="g-3">
                        {statusBreakdown.map((item) => {
                            const { color, icon } = getStatusConfig(item.status);
                            const hasData = item.count > 0;

                            return (
                                <Col key={item.status} xs={6} md={4} lg={2}>
                                    <Card 
                                        className={`border-0 bg-${color} bg-opacity-10 h-100`} 
                                        style={{ 
                                            borderRadius: '8px',
                                            opacity: hasData ? 1 : 0.45
                                        }}
                                    >
                                        <CardBody className="text-center p-2.5 d-flex flex-column justify-content-center align-items-center" style={{ minHeight: '90px' }}>
                                            <IconifyIcon icon={icon} className={`text-${color} fs-18 mb-1.5`} />
                                            <h5 className={`mb-1 text-${color} fw-bold font-monospace fs-13`}>
                                                {formatCurrency(item.amount)}
                                            </h5>
                                            <p className="text-muted mb-0 fs-10 fw-semibold text-truncate w-100">
                                                {item.label} ({item.count})
                                            </p>
                                        </CardBody>
                                    </Card>
                                </Col>
                            );
                        })}
                    </Row>
                </div>
            )}
        </div>
    );
};

export default SalaryAdvanceStatistics;
