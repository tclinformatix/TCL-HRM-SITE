import React, { useState } from 'react';
import { Row, Col, Card, CardBody, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

// A premium SVG-based circular progress ring component with hover scaling
const RecoveryRing = ({ percentage, color = '#10b981', size = 100, strokeWidth = 8, isHovered }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

    return (
        <div 
            className="position-relative d-inline-flex align-items-center justify-content-center" 
            style={{ 
                width: size, 
                height: size,
                transform: isHovered ? 'scale(1.08) rotate(5deg)' : 'scale(1) rotate(0deg)',
                transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)'
            }}
        >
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
    // Interactive states for subtle hover animations
    const [hoveredKpi, setHoveredKpi] = useState(null);
    const [hoveredStatus, setHoveredStatus] = useState(null);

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
                return { color: '#b45309', bg: '#fef3c7', dotColor: '#d97706', cardBg: 'rgba(217, 119, 6, 0.02)' };
            case 'APPROVED':
                return { color: '#1d4ed8', bg: '#dbeafe', dotColor: '#2563eb', cardBg: 'rgba(37, 99, 235, 0.02)' };
            case 'PAID':
                return { color: '#047857', bg: '#d1fae5', dotColor: '#059669', cardBg: 'rgba(5, 150, 105, 0.02)' };
            case 'RECOVERED':
                return { color: '#4338ca', bg: '#e0e7ff', dotColor: '#4f46e5', cardBg: 'rgba(79, 70, 229, 0.02)' };
            case 'REJECTED':
                return { color: '#b91c1c', bg: '#fee2e2', dotColor: '#dc2626', cardBg: 'rgba(220, 38, 38, 0.02)' };
            case 'CANCELLED':
            default:
                return { color: '#374151', bg: '#f3f4f6', dotColor: '#9ca3af', cardBg: 'rgba(156, 163, 175, 0.02)' };
        }
    };

    const totalsConfig = [
        {
            key: 'taken',
            label: 'TOTAL ADVANCE TAKEN',
            amount: totalTaken,
            accentColor: '#4f46e5',
            shadowColor: 'rgba(79, 70, 229, 0.08)',
            bgGradient: 'linear-gradient(135deg, rgba(79, 70, 229, 0.02) 0%, #ffffff 100%)',
            icon: 'solar:card-transfer-broken',
            iconBg: 'rgba(79, 70, 229, 0.06)',
            iconColor: '#4f46e5',
            renderFooter: () => (
                <span className="text-muted fs-12 fw-medium d-flex align-items-center gap-1.5">
                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-14" />
                    {totalRequests} Requests overall
                </span>
            ),
        },
        {
            key: 'recovered',
            label: 'TOTAL RECOVERED',
            amount: totalRecovered,
            accentColor: '#10b981',
            shadowColor: 'rgba(16, 185, 129, 0.08)',
            bgGradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.02) 0%, #ffffff 100%)',
            icon: 'solar:refresh-circle-broken',
            iconBg: 'rgba(16, 185, 129, 0.06)',
            iconColor: '#10b981',
            renderFooter: () => (
                <div className="w-100 mt-1">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-muted fs-11">Recovery Rate</span>
                        <span className="text-success fw-bold fs-11">{recoveredPercent.toFixed(1)}%</span>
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
            shadowColor: 'rgba(249, 115, 22, 0.08)',
            bgGradient: 'linear-gradient(135deg, rgba(249, 115, 22, 0.02) 0%, #ffffff 100%)',
            icon: 'solar:wallet-money-broken',
            iconBg: 'rgba(249, 115, 22, 0.06)',
            iconColor: '#f97316',
            renderFooter: () => (
                <div className="w-100 mt-1">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-muted fs-11">Outstanding Rate</span>
                        <span className="text-warning fw-bold fs-11">{outstandingPercent.toFixed(1)}%</span>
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
            <Row className="g-4">
                {/* Left Column (col-lg-8): Financial Overview Dashboard */}
                <Col lg={8} md={12}>
                    <Row className="g-4">
                        {/* Card 1: Total Advance Taken */}
                        <Col md={12}>
                            <Card 
                                className="border-0 bg-white overflow-hidden" 
                                style={{ 
                                    borderRadius: '12px',
                                    background: totalsConfig[0].bgGradient,
                                    boxShadow: hoveredKpi === 'taken' ? `0 8px 20px -4px ${totalsConfig[0].shadowColor}` : '0 2px 8px rgba(0,0,0,0.03)',
                                    transform: hoveredKpi === 'taken' ? 'translateY(-2px)' : 'translateY(0)',
                                    transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
                                    cursor: 'pointer'
                                }}
                                onMouseEnter={() => setHoveredKpi('taken')}
                                onMouseLeave={() => setHoveredKpi(null)}
                            >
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
                                            background: totalsConfig[0].iconBg, 
                                            color: totalsConfig[0].iconColor,
                                            transform: hoveredKpi === 'taken' ? 'scale(1.1) rotate(5deg)' : 'scale(1) rotate(0deg)',
                                            transition: 'transform 0.3s ease'
                                        }}
                                    >
                                        <IconifyIcon icon={totalsConfig[0].icon} style={{ fontSize: '28px' }} />
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>

                        {/* Card 2: Recovery Ledger */}
                        <Col md={12}>
                            <Card 
                                className="border-0 bg-white overflow-hidden" 
                                style={{ 
                                    borderRadius: '12px',
                                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.01) 0%, #ffffff 100%)',
                                    boxShadow: hoveredKpi === 'recovered' ? '0 8px 20px -4px rgba(16, 185, 129, 0.08)' : '0 2px 8px rgba(0,0,0,0.03)',
                                    transform: hoveredKpi === 'recovered' ? 'translateY(-2px)' : 'translateY(0)',
                                    transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
                                    cursor: 'pointer'
                                }}
                                onMouseEnter={() => setHoveredKpi('recovered')}
                                onMouseLeave={() => setHoveredKpi(null)}
                            >
                                <div style={{ height: '4px', background: 'linear-gradient(90deg, #10b981 0%, #f59e0b 100%)' }} />
                                <CardBody className="p-4">
                                    <div className="mb-4">
                                        <span className="text-secondary fw-semibold fs-11" style={{ letterSpacing: '0.08em' }}>RECOVERY LEDGER</span>
                                    </div>
                                    <Row className="align-items-center g-4">
                                        {/* Recovery Circle Ring */}
                                        <Col xs={12} md={4} className="d-flex justify-content-center border-end border-light-subtle pe-md-4">
                                            <RecoveryRing percentage={recoveredPercent} color="#10b981" size={110} strokeWidth={9} isHovered={hoveredKpi === 'recovered'} />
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
                    <Card 
                        className="border-0 bg-white h-100 overflow-hidden" 
                        style={{ 
                            borderRadius: '12px',
                            boxShadow: hoveredKpi === 'pipeline' ? '0 8px 20px -4px rgba(99, 102, 241, 0.08)' : '0 2px 8px rgba(0,0,0,0.03)',
                            transform: hoveredKpi === 'pipeline' ? 'translateY(-2px)' : 'translateY(0)',
                            transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
                            cursor: 'pointer'
                        }}
                        onMouseEnter={() => setHoveredKpi('pipeline')}
                        onMouseLeave={() => setHoveredKpi(null)}
                    >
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
                                    const isItemHovered = hoveredStatus === item.status;
                                    const width = maxStatusAmount > 0 ? (item.amount / maxStatusAmount) * 100 : 0;

                                    return (
                                        <div 
                                            key={item.status} 
                                            style={{ 
                                                opacity: hasData ? 1 : 0.35, 
                                                transform: isItemHovered ? 'translateX(4px)' : 'translateX(0)',
                                                background: isItemHovered ? theme.cardBg : 'transparent',
                                                padding: '4px 6px',
                                                marginLeft: '-6px',
                                                marginRight: '-6px',
                                                borderRadius: '6px',
                                                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)' 
                                            }}
                                            onMouseEnter={() => hasData && setHoveredStatus(item.status)}
                                            onMouseLeave={() => setHoveredStatus(null)}
                                        >
                                            <div className="d-flex align-items-center justify-content-between mb-1.5">
                                                <div className="d-flex align-items-center gap-2 min-w-0">
                                                    <span 
                                                        className="d-inline-block rounded-circle flex-shrink-0" 
                                                        style={{ 
                                                            width: '6px', 
                                                            height: '6px', 
                                                            background: theme.dotColor,
                                                            transform: isItemHovered ? 'scale(1.3)' : 'scale(1)',
                                                            transition: 'transform 0.2s ease'
                                                        }} 
                                                    />
                                                    <span className="text-dark fw-semibold fs-11 text-truncate">{item.label}</span>
                                                    {hasData && (
                                                        <span 
                                                            className="badge rounded-pill font-9 px-1.5 py-0.5" 
                                                            style={{ 
                                                                background: theme.bg, 
                                                                color: theme.color, 
                                                                fontSize: '8px', 
                                                                fontWeight: '700',
                                                                transform: isItemHovered ? 'scale(1.05)' : 'scale(1)',
                                                                transition: 'transform 0.2s ease'
                                                            }}
                                                        >
                                                            {item.count}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-dark fw-bold font-monospace fs-12">
                                                    {formatCurrency(item.amount)}
                                                </span>
                                            </div>
                                            <div className="progress" style={{ height: '3.5px', borderRadius: '2px', background: '#f1f5f9' }}>
                                                <div 
                                                    className="progress-bar" 
                                                    style={{ 
                                                        width: `${width}%`, 
                                                        background: `linear-gradient(90deg, ${theme.dotColor} 0%, rgba(255,255,255,0.4) 150%)`,
                                                        transition: 'width 0.8s ease'
                                                    }} 
                                                />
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
