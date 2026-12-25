import { Card, Row, Col, Badge, ProgressBar } from 'react-bootstrap';
import { AppButton, IconifyIcon } from '@/core';

/**
 * Professional, readable setup-progress header with balanced breathing space and clean alignment.
 */
const ProgressHeader = ({ done = 0, total = 0, loading = false, activeFilter = 'all', onFilterChange }) => {
    const pct = total ? Math.round((done / total) * 100) : 0;
    const isComplete = pct === 100 && total > 0;
    const remaining = Math.max(total - done, 0);

    return (
        <Card className="mb-3 border border-light-subtle shadow-sm overflow-hidden">
            <Card.Body className="p-4">
                <Row className="g-4 align-items-center justify-content-between">
                    {/* Left: Setup Title, Subtitle, and Progress Bar */}
                    <Col lg={7} xl={7}>
                        <div className="d-flex align-items-start gap-3">
                            <div
                                className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 mt-0.5 border"
                                style={{
                                    width: 40,
                                    height: 40,
                                    background: isComplete ? 'var(--bs-success-bg-subtle)' : 'var(--bs-primary-bg-subtle)',
                                    borderColor: isComplete ? 'rgba(var(--bs-success-rgb), 0.3)' : 'rgba(var(--bs-primary-rgb), 0.3)',
                                    color: isComplete ? 'var(--bs-success)' : 'var(--bs-primary)',
                                }}
                            >
                                <IconifyIcon icon={isComplete ? "solar:verified-check-bold" : "solar:checklist-minimalistic-broken"} className="fs-20" />
                            </div>

                            <div className="flex-grow-1" style={{ minWidth: 0 }}>
                                <div className="d-flex align-items-center gap-2 mb-1.5 flex-wrap">
                                    <h5 className="mb-0 fw-bold text-body">Accounting Setup Checklist</h5>
                                    {isComplete ? (
                                        <Badge bg="success" className="badge-soft-success border border-success border-opacity-25 px-2.5 py-1 fs-11 fw-semibold">
                                            <IconifyIcon icon="solar:check-circle-bold" className="me-1" />
                                            Ready to Transact
                                        </Badge>
                                    ) : (
                                        <Badge bg="primary" className="badge-soft-primary border border-primary border-opacity-25 px-2.5 py-1 fs-11 fw-semibold">
                                            {remaining} {remaining === 1 ? 'step' : 'steps'} remaining
                                        </Badge>
                                    )}
                                </div>

                                <p className="text-muted fs-13 mb-3" style={{ lineHeight: '1.5', maxWidth: '640px' }}>
                                    {isComplete
                                        ? 'All core accounting configurations are completed. Financial modules and transaction posting are fully active.'
                                        : 'Configure your base currency, fiscal calendar, chart of accounts, and sub-ledger rules in sequence to enable accounting transactions.'}
                                </p>

                                <div style={{ maxWidth: '640px' }}>
                                    <div className="d-flex align-items-center justify-content-between mb-1.5 fs-12">
                                        <span className="text-muted fw-medium">Setup Completion</span>
                                        <span className="fw-bold font-monospace text-primary">{pct}%</span>
                                    </div>
                                    <ProgressBar
                                        now={pct}
                                        variant={isComplete ? 'success' : 'primary'}
                                        style={{ height: '8px', borderRadius: '50rem' }}
                                        className="bg-light-subtle border border-light-subtle"
                                    />
                                </div>
                            </div>
                        </div>
                    </Col>

                    {/* Right: Clean Metric KPI Cards & Quick Filters */}
                    <Col lg={5} xl={4}>
                        <div className="d-flex flex-column gap-3">
                            <Row className="g-2">
                                <Col xs={6}>
                                    <div className="p-3 rounded-3 border border-light-subtle bg-light-subtle d-flex flex-column justify-content-center">
                                        <span className="text-body-secondary fs-11 fw-bold text-uppercase" style={{ letterSpacing: '0.5px' }}>Completed</span>
                                        <div className="d-flex align-items-baseline gap-1 mt-1">
                                            <span className="fs-22 fw-bold text-success font-monospace">{done}</span>
                                            <span className="text-muted fs-12 font-monospace">/ {total}</span>
                                        </div>
                                    </div>
                                </Col>
                                <Col xs={6}>
                                    <div className="p-3 rounded-3 border border-light-subtle bg-light-subtle d-flex flex-column justify-content-center">
                                        <span className="text-body-secondary fs-11 fw-bold text-uppercase" style={{ letterSpacing: '0.5px' }}>Remaining</span>
                                        <div className="d-flex align-items-baseline gap-1 mt-1">
                                            <span className={`fs-22 fw-bold font-monospace ${remaining > 0 ? 'text-primary' : 'text-muted'}`}>{remaining}</span>
                                            <span className="text-muted fs-12 font-monospace">steps</span>
                                        </div>
                                    </div>
                                </Col>
                            </Row>

                            {/* Quick Filter Pill Buttons */}
                            {onFilterChange && (
                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                    {[
                                        { key: 'all', label: `All (${total})` },
                                        { key: 'pending', label: `Pending (${remaining})` },
                                        { key: 'completed', label: `Configured (${done})` },
                                    ].map((tab) => (
                                        <AppButton
                                            key={tab.key}
                                            size="sm"
                                            pill
                                            variant={activeFilter === tab.key ? 'primary' : 'light'}
                                            onClick={() => onFilterChange(tab.key)}
                                            className={`py-1 px-3 fs-11 fw-semibold transition-all ${
                                                activeFilter === tab.key
                                                    ? 'shadow-sm'
                                                    : 'border border-light-subtle text-body-secondary'
                                            }`}
                                        >
                                            {tab.label}
                                        </AppButton>
                                    ))}
                                </div>
                            )}
                        </div>
                    </Col>
                </Row>
            </Card.Body>
        </Card>
    );
};

export default ProgressHeader;

