import React from 'react';
import { Row, Col, Card, CardBody, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

// A premium SVG-based circular progress ring component
const RecoveryRing = ({ percentage, color = '#10b981', size = 100, strokeWidth = 8 }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

    return (
        <div className="position-relative d-inline-flex align-items-center justify-content-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
                {/* Background Circle */}
                <circle
                    stroke="#f1f5f9"
                    fill="transparent"
                    strokeWidth={strokeWidth}
                    r={radius}
                    cx={size / 2}
                    cy={size / 2}
                />
                {/* Progress Circle */}
                <circle
                    stroke={color}
                    fill="transparent"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    r={radius}
                    cx={size / 2}
                    cy={size / 2}
                    style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }}
                />
            </svg>
            <div className="position-absolute d-flex flex-column align-items-center justify-content-center">
                <span className="fw-extrabold text-dark fs-14 font-monospace">{percentage.toFixed(1)}%</span>
                <span className="text-secondary fw-semibold fs-9" style={{ letterSpacing: '0.05em' }}>RECOVERED</span>
            </div>
        </div>
    );
};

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
    const maxStatusAmount = Math.max(...statusBreakdown.map(s => s.amount || 1), 1);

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

    return (
        <div className="mb-4">
            <Row className="g-4">
                {/* Left Column (col-lg-8): Financial Overview Dashboard */}
                <Col lg={8} md={12}>
                    <Row className="g-4">
                        {/* Card 1: Total Advance Taken */}
                        <Col md={12}>
                            <Card className="border-0 shadow-sm bg-white overflow-hidden" style={{ borderRadius: '12px' }}>
                                <div style={{ height: '4px', background: 'linear-gradient(90deg, #4f46e5 0%, #818cf8 100%)' }} />
                                <CardBody className="p-4 d-flex align-items-center justify-content-between">
                                    <div>
                                        <span className="text-secondary fw-semibold fs-11" style={{ letterSpacing: '0.08em' }}>TOTAL ADVANCE VOLUME</span>
                                        <h1 className="fw-extrabold text-dark font-monospace mt-2 mb-1" style={{ fontSize: '32px', letterSpacing: '-0.5px' }}>
                                            {formatCurrency(totalTaken)}
                                        </h1>
                                        <div className="d-flex align-items-center gap-2 text-muted fs-12 mt-2">
                                            <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-15" />
                                            <span>{totalRequests} Requests logged across the company</span>
                                        </div>
                                    </div>
                                    <div 
                                        className="rounded-circle d-flex align-items-center justify-content-center" 
                                        style={{ 
                                            width: '56px', 
                                            height: '56px', 
                                            background: 'rgba(79, 70, 229, 0.05)', 
                                            color: '#4f46e5' 
                                        }}
                                    >
                                        <IconifyIcon icon="solar:card-transfer-broken" style={{ fontSize: '28px' }} />
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        {/* Card 2: Recovery Ledger */}
                        <Col md={12}>
                            <Card className="border-0 shadow-sm bg-white overflow-hidden" style={{ borderRadius: '12px' }}>
                                <div style={{ height: '4px', background: 'linear-gradient(90deg, #10b981 0%, #f59e0b 100%)' }} />
                                <CardBody className="p-4">
                                    <div className="mb-4">
                                        <span className="text-secondary fw-semibold fs-11" style={{ letterSpacing: '0.08em' }}>RECOVERY LEDGER</span>
                                    </div>
                                    <Row className="align-items-center g-4">
                                        {/* Recovery Circle Ring */}
                                        <Col xs={12} md={4} className="d-flex justify-content-center border-end border-light-subtle pe-md-4">
                                            <RecoveryRing percentage={recoveredPercent} color="#10b981" size={110} strokeWidth={9} />
                                        </Col>
                                        
                                        {/* Progress Meters */}
                                        <Col xs={12} md={8} className="ps-md-4">
                                            <div className="mb-3">
                                                <div className="d-flex justify-content-between align-items-center mb-1.5">
                                                    <span className="text-secondary fw-bold fs-11" style={{ letterSpacing: '0.02em' }}>RECOVERED FUNDS</span>
                                                    <span className="text-success fw-bold fs-13 font-monospace">{recoveredPercent.toFixed(1)}%</span>
                                                </div>
                                                <h4 className="fw-bold text-dark font-monospace mb-2" style={{ fontSize: '20px' }}>
                                                    {formatCurrency(totalRecovered)}
                                                </h4>
                                                <ProgressBar 
                                                    now={recoveredPercent} 
                                                    variant="success" 
                                                    style={{ height: '5px', borderRadius: '3px', background: '#f1f5f9' }} 
                                                />
                                            </div>
                                            
                                            <div>
                                                <div className="d-flex justify-content-between align-items-center mb-1.5">
                                                    <span className="text-secondary fw-bold fs-11" style={{ letterSpacing: '0.02em' }}>OUTSTANDING BALANCE</span>
                                                    <span className="text-warning fw-bold fs-13 font-monospace">{outstandingPercent.toFixed(1)}%</span>
                                                </div>
                                                <h4 className="fw-bold text-dark font-monospace mb-2" style={{ fontSize: '20px' }}>
                                                    {formatCurrency(totalOutstanding)}
                                                </h4>
                                                <ProgressBar 
                                                    now={outstandingPercent} 
                                                    variant="warning" 
                                                    style={{ height: '5px', borderRadius: '3px', background: '#f1f5f9' }} 
                                                />
                                            </div>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </Col>

                {/* Right Column (col-lg-4): Status Distribution Pipeline */}
                <Col lg={4} md={12}>
                    <Card className="border-0 shadow-sm bg-white h-100 overflow-hidden" style={{ borderRadius: '12px' }}>
                        <div style={{ height: '4px', background: 'linear-gradient(90deg, #6366f1 0%, #a855f7 100%)' }} />
                        <CardBody className="p-4 d-flex flex-column h-100">
                            <div className="mb-4">
                                <span className="text-secondary fw-semibold fs-11" style={{ letterSpacing: '0.08em' }}>REQUEST PIPELINE</span>
                                <h5 className="fw-bold text-dark mt-1 mb-0 fs-14">Status Distribution</h5>
                            </div>

                            <div className="d-flex flex-column justify-content-between flex-grow-1" style={{ gap: '18px' }}>
                                {statusBreakdown.map((item) => {
                                    const theme = getStatusTheme(item.status);
                                    const hasData = item.count > 0;
                                    const width = maxStatusAmount > 0 ? (item.amount / maxStatusAmount) * 100 : 0;

                                    return (
                                        <div key={item.status} style={{ opacity: hasData ? 1 : 0.4, transition: 'all 0.2s ease' }}>
                                            <div className="d-flex align-items-center justify-content-between mb-1.5">
                                                <div className="d-flex align-items-center gap-2 min-w-0">
                                                    <span 
                                                        className="d-inline-block rounded-circle flex-shrink-0" 
                                                        style={{ width: '6px', height: '6px', background: theme.dotColor }} 
                                                    />
                                                    <span className="text-dark fw-semibold fs-11 text-truncate">{item.label}</span>
                                                    {hasData && (
                                                        <span 
                                                            className="badge rounded-pill font-9 px-1.5 py-0.5" 
                                                            style={{ background: theme.bg, color: theme.color, fontSize: '8px', fontWeight: '600' }}
                                                        >
                                                            {item.count}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-dark fw-bold font-monospace fs-12">
                                                    {formatCurrency(item.amount)}
                                                </span>
                                            </div>
                                            <div className="progress" style={{ height: '3px', borderRadius: '1.5px', background: '#f1f5f9' }}>
                                                <div className="progress-bar" style={{ width: `${width}%`, background: theme.dotColor }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default SalaryAdvanceStatistics;
