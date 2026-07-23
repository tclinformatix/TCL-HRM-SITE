import React from 'react';
import { Row, Col, Card, CardBody, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const SalaryAdvanceStatistics = ({ statistics, loading }) => {
    if (loading) {
        return (
            <Card className="border border-light-subtle shadow-sm mb-4" style={{ borderRadius: '12px' }}>
                <CardBody className="d-flex justify-content-center align-items-center py-5">
                    <div className="spinner-border text-primary" role="status" style={{ width: '1.5rem', height: '1.5rem' }}>
                        <span className="visually-hidden">Loading statistics...</span>
                    </div>
                    <span className="ms-3 text-muted fw-medium fs-14">Generating payroll insights...</span>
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

    const getStatusTheme = (status) => {
        switch (status) {
            case 'PENDING':
                return { color: '#b45309', bg: '#fef3c7', dotColor: '#d97706' };
            case 'APPROVED':
                return { color: '#1d4ed8', bg: '#dbeafe', dotColor: '#2563eb' };
            case 'PAID':
                return { color: '#047857', bg: '#d1fae5', dotColor: '#059669' };
            case 'RECOVERED':
                return { color: '#4338ca', bg: '#e0e7ff', dotColor: '#4f46e5' };
            case 'REJECTED':
                return { color: '#b91c1c', bg: '#fee2e2', dotColor: '#dc2626' };
            case 'CANCELLED':
            default:
                return { color: '#374151', bg: '#f3f4f6', dotColor: '#9ca3af' };
        }
    };

    const totalsConfig = [
        {
            key: 'taken',
            label: 'TOTAL ADVANCE TAKEN',
            amount: totalTaken,
            accentColor: '#4f46e5',
            icon: 'solar:card-transfer-broken',
            iconBg: 'rgba(79, 70, 229, 0.05)',
            iconColor: '#4f46e5',
            renderFooter: () => (
                <span className="text-muted fs-12 fw-medium d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:document-text-broken" className="fs-14" />
                    {totalRequests} Requests overall
                </span>
            ),
        },
        {
            key: 'recovered',
            label: 'TOTAL RECOVERED',
            amount: totalRecovered,
            accentColor: '#10b981',
            icon: 'solar:refresh-circle-broken',
            iconBg: 'rgba(16, 185, 129, 0.05)',
            iconColor: '#10b981',
            renderFooter: () => (
                <div className="w-100 mt-1">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-muted fs-11">Recovery Rate</span>
                        <span className="text-success fw-semibold fs-11">{recoveredPercent.toFixed(1)}%</span>
                    </div>
                    <ProgressBar 
                        now={recoveredPercent} 
                        variant="success" 
                        style={{ height: '4px', borderRadius: '2px', background: '#f1f5f9' }} 
                    />
                </div>
            ),
        },
        {
            key: 'outstanding',
            label: 'TOTAL OUTSTANDING',
            amount: totalOutstanding,
            accentColor: '#f97316',
            icon: 'solar:wallet-money-broken',
            iconBg: 'rgba(249, 115, 22, 0.05)',
            iconColor: '#f97316',
            renderFooter: () => (
                <div className="w-100 mt-1">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-muted fs-11">Outstanding Rate</span>
                        <span className="text-warning fw-semibold fs-11">{outstandingPercent.toFixed(1)}%</span>
                    </div>
                    <ProgressBar 
                        now={outstandingPercent} 
                        variant="warning" 
                        style={{ height: '4px', borderRadius: '2px', background: '#f1f5f9' }} 
                    />
                </div>
            ),
        },
    ];

    return (
        <div className="mb-4">
            {/* Top KPI Cards Row */}
            <Row className="g-4 mb-4">
                {totalsConfig.map((card) => (
                    <Col key={card.key} md={4} sm={12}>
                        <Card 
                            className="border border-light-subtle bg-white h-100" 
                            style={{ 
                                borderRadius: '10px', 
                                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                                minHeight: '135px'
                            }}
                        >
                            <CardBody className="p-4 d-flex flex-column justify-content-between">
                                <div>
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <span className="text-secondary fw-semibold fs-11" style={{ letterSpacing: '0.06em' }}>
                                            {card.label}
                                        </span>
                                        <div 
                                            className="rounded-circle d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '36px',
                                                height: '36px',
                                                background: card.iconBg,
                                                color: card.iconColor,
                                            }}
                                        >
                                            <IconifyIcon icon={card.icon} className="fs-18" />
                                        </div>
                                    </div>
                                    <h3 className="fw-bold text-dark font-monospace mb-0" style={{ fontSize: '26px', letterSpacing: '-0.5px' }}>
                                        {formatCurrency(card.amount)}
                                    </h3>
                                </div>
                                <div className="mt-3 pt-2 border-top border-light-subtle d-flex align-items-center">
                                    {card.renderFooter()}
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* Bottom Section: Pipeline Breakdown (Completely Border-free items, Spacious) */}
            {statusBreakdown.length > 0 && (
                <Card className="border border-light-subtle bg-white" style={{ borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <CardBody className="p-4">
                        <div className="d-flex align-items-center justify-content-between border-bottom border-light pb-3 mb-4">
                            <div>
                                <h5 className="fw-semibold text-dark mb-1 fs-14" style={{ letterSpacing: '0.02em' }}>REQUEST PIPELINE</h5>
                                <p className="text-muted mb-0 fs-12">Track the volume and status distribution of all advance requests.</p>
                            </div>
                            <div className="bg-light px-3 py-2 rounded-pill border border-light-subtle">
                                <span className="text-dark fw-bold fs-12 font-monospace">{totalRequests} Total Requests</span>
                            </div>
                        </div>
                        
                        <Row className="g-4">
                            {statusBreakdown.map((item) => {
                                const theme = getStatusTheme(item.status);
                                const hasData = item.count > 0;

                                return (
                                    <Col key={item.status} xs={12} sm={6} md={4} lg={2}>
                                        <div 
                                            className="h-100 d-flex flex-column"
                                            style={{
                                                opacity: hasData ? 1 : 0.35,
                                                transition: 'opacity 0.2s ease',
                                            }}
                                        >
                                            <div className="d-flex align-items-center gap-2 mb-2">
                                                <span 
                                                    className="d-inline-block rounded-circle flex-shrink-0"
                                                    style={{ width: '8px', height: '8px', background: theme.dotColor }}
                                                />
                                                <span className="text-secondary fw-semibold fs-11" style={{ letterSpacing: '0.04em' }}>
                                                    {item.label.toUpperCase()}
                                                </span>
                                            </div>
                                            <div className="fs-18 fw-bold text-dark font-monospace mb-2 ps-3">
                                                {formatCurrency(item.amount)}
                                            </div>
                                            <div className="text-muted fs-12 mt-auto ps-3 fw-medium">
                                                {item.count} {item.count === 1 ? 'request' : 'requests'}
                                            </div>
                                        </div>
                                    </Col>
                                );
                            })}
                        </Row>
                    </CardBody>
                </Card>
            )}
        </div>
    );
};

export default SalaryAdvanceStatistics;
