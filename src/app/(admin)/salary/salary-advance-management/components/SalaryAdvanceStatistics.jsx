import React, { useState } from 'react';
import { Row, Col, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const SalaryAdvanceStatistics = ({ statistics, loading }) => {
    // Keep track of which card is hovered for interactive micro-animations
    const [hoveredCard, setHoveredCard] = useState(null);

    if (loading) {
        return (
            <Card className="border-0 shadow-sm mb-4" style={{ borderRadius: '12px' }}>
                <CardBody className="d-flex justify-content-center align-items-center py-4">
                    <div className="spinner-border spinner-border-sm text-primary" role="status">
                        <span className="visually-hidden">Loading statistics...</span>
                    </div>
                    <span className="ms-2 text-muted fs-14">Updating statistics...</span>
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

    // Helper for status styling
    const getStatusStyle = (status) => {
        switch (status) {
            case 'PENDING':
                return {
                    color: 'warning',
                    icon: 'solar:clock-circle-broken',
                    gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(245, 158, 11, 0.02) 100%)',
                };
            case 'APPROVED':
                return {
                    color: 'info',
                    icon: 'solar:check-circle-broken',
                    gradient: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(59, 130, 246, 0.02) 100%)',
                };
            case 'PAID':
                return {
                    color: 'success',
                    icon: 'solar:dollar-minimalistic-broken',
                    gradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0.02) 100%)',
                };
            case 'RECOVERED':
                return {
                    color: 'primary',
                    icon: 'solar:refresh-circle-broken',
                    gradient: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(99, 102, 241, 0.02) 100%)',
                };
            case 'REJECTED':
                return {
                    color: 'danger',
                    icon: 'solar:close-circle-broken',
                    gradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(239, 68, 68, 0.02) 100%)',
                };
            case 'CANCELLED':
            default:
                return {
                    color: 'secondary',
                    icon: 'solar:ban-broken',
                    gradient: 'linear-gradient(135deg, rgba(107, 114, 128, 0.08) 0%, rgba(107, 114, 128, 0.02) 100%)',
                };
        }
    };

    const totalsConfig = [
        {
            key: 'taken',
            label: 'Total Advance Taken',
            amount: totals.total_advance_taken,
            borderColor: '#6366f1',
            icon: 'solar:money-bag-broken',
            bgGradient: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(99, 102, 241, 0.03) 100%)',
            iconBg: 'rgba(99, 102, 241, 0.1)',
            iconColor: '#6366f1',
        },
        {
            key: 'recovered',
            label: 'Total Recovered',
            amount: totals.total_recovered,
            borderColor: '#10b981',
            icon: 'solar:refresh-circle-broken',
            bgGradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.03) 100%)',
            iconBg: 'rgba(16, 185, 129, 0.1)',
            iconColor: '#10b981',
        },
        {
            key: 'outstanding',
            label: 'Total Outstanding',
            amount: totals.total_outstanding,
            borderColor: '#ef4444',
            icon: 'solar:wallet-broken',
            bgGradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(239, 68, 68, 0.03) 100%)',
            iconBg: 'rgba(239, 68, 68, 0.1)',
            iconColor: '#ef4444',
        },
    ];

    return (
        <div className="mb-4">
            {/* Totals Section */}
            <Row className="mb-3 g-3">
                {totalsConfig.map((card) => {
                    const isHovered = hoveredCard === card.key;
                    return (
                        <Col key={card.key} md={4} sm={12}>
                            <Card
                                className="border-0 shadow-sm h-100"
                                style={{
                                    borderRadius: '12px',
                                    background: card.bgGradient,
                                    borderLeft: `4px solid ${card.borderColor}`,
                                    transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
                                    boxShadow: isHovered ? '0 6px 16px rgba(0,0,0,0.08)' : '0 2px 4px rgba(0,0,0,0.02)',
                                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                    cursor: 'pointer',
                                }}
                                onMouseEnter={() => setHoveredCard(card.key)}
                                onMouseLeave={() => setHoveredCard(null)}
                            >
                                <CardBody className="p-3 d-flex align-items-center justify-content-between">
                                    <div>
                                        <p className="text-muted mb-1 fs-12 fw-medium">{card.label}</p>
                                        <h3 className="mb-0 fw-bold text-dark font-monospace">
                                            {formatCurrency(card.amount)}
                                        </h3>
                                    </div>
                                    <div
                                        className="rounded-circle p-2 d-flex align-items-center justify-content-center"
                                        style={{
                                            width: '48px',
                                            height: '48px',
                                            background: card.iconBg,
                                            color: card.iconColor,
                                            transform: isHovered ? 'scale(1.1)' : 'scale(1)',
                                            transition: 'transform 0.25s ease',
                                        }}
                                    >
                                        <IconifyIcon icon={card.icon} className="fs-24" />
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    );
                })}
            </Row>

            {/* Status Breakdown Section */}
            {statusBreakdown.length > 0 && (
                <Card className="border-0 shadow-sm" style={{ borderRadius: '12px' }}>
                    <CardBody className="p-3">
                        <div className="d-flex align-items-center mb-3">
                            <IconifyIcon icon="solar:chart-square-broken" className="text-muted fs-18 me-2" />
                            <h6 className="mb-0 fw-semibold text-dark fs-14">Status Breakdown</h6>
                        </div>
                        <Row className="g-3">
                            {statusBreakdown.map((item) => {
                                const { color, icon, gradient } = getStatusStyle(item.status);
                                const isHovered = hoveredCard === item.status;
                                return (
                                    <Col key={item.status} xs={6} md={4} lg={2}>
                                        <div
                                            className={`p-2 rounded border border-light-subtle d-flex flex-column h-100`}
                                            style={{
                                                minHeight: '80px',
                                                background: gradient,
                                                transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
                                                boxShadow: isHovered ? '0 4px 8px rgba(0,0,0,0.05)' : 'none',
                                                transition: 'all 0.2s ease-in-out',
                                                cursor: 'pointer',
                                            }}
                                            onMouseEnter={() => setHoveredCard(item.status)}
                                            onMouseLeave={() => setHoveredCard(null)}
                                        >
                                            <div className="d-flex align-items-start justify-content-between mb-1">
                                                <span className="text-muted fs-11 fw-semibold text-truncate me-1">{item.label}</span>
                                                <span className={`badge bg-${color}-subtle text-${color} rounded-pill font-11 px-1.5 py-0.5`}>
                                                    {item.count}
                                                </span>
                                            </div>
                                            <div className="mt-auto d-flex align-items-center justify-content-between">
                                                <span className={`text-${color} fw-bold font-monospace fs-13`}>
                                                    {formatCurrency(item.amount)}
                                                </span>
                                                <IconifyIcon icon={icon} className={`text-${color} fs-16 opacity-75`} />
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
