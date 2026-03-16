'use client';

import { Col, Card, CardBody, CardHeader, ProgressBar, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const WORK_STATUS = {
    pending:     { bg: 'warning',   label: 'Pending'     },
    planned:     { bg: 'info',      label: 'Planned'     },
    in_progress: { bg: 'primary',   label: 'In Progress' },
    paused:      { bg: 'secondary', label: 'Paused'      },
    delayed:     { bg: 'danger',    label: 'Delayed'     },
    cancelled:   { bg: 'dark',      label: 'Cancelled'   },
    completed:   { bg: 'success',   label: 'Completed'   },
    closed:      { bg: 'success',   label: 'Closed'      },
};

const StatTile = ({ label, value, bg }) => (
    <Col xs={6} sm={4} md={2}>
        <div className="border rounded text-center py-2 px-1 h-100">
            <div className={`fw-bold fs-4 text-${bg}`}>{value}</div>
            <small className="text-muted">{label}</small>
        </div>
    </Col>
);

const StatisticsSection = ({ breakdown, total, done, progress }) => (
    <Card>
        <CardHeader className="py-2 border-bottom">
            <span className="fw-semibold d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:chart-2-broken" className="fs-18" />
                Statistics
            </span>
        </CardHeader>
        <CardBody>

            {/* ── Stat tiles ───────────────────────────────────── */}
            <Row className="g-2 mb-4">
                <StatTile label="Total"       value={total}                      bg="primary"   />
                <StatTile label="Pending"     value={breakdown.pending      ?? 0} bg="warning"   />
                <StatTile label="In Progress" value={breakdown.in_progress  ?? 0} bg="info"      />
                <StatTile label="Delayed"     value={breakdown.delayed      ?? 0} bg="danger"    />
                <StatTile label="Completed"   value={breakdown.completed    ?? 0} bg="success"   />
                <StatTile label="Cancelled"   value={breakdown.cancelled    ?? 0} bg="secondary" />
            </Row>

            {/* ── Full breakdown ───────────────────────────────── */}
            <Row className="g-2 mb-4">
                {Object.entries(breakdown).map(([key, val]) => {
                    const s   = WORK_STATUS[key] ?? { bg: 'secondary', label: key };
                    const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                    return (
                        <Col md={6} key={key}>
                            <div className="d-flex align-items-center justify-content-between mb-1">
                                <small className="text-capitalize text-muted">{s.label}</small>
                                <small className="fw-semibold">
                                    {val} <span className="text-muted fw-normal">({pct}%)</span>
                                </small>
                            </div>
                            <ProgressBar now={pct} variant={s.bg} style={{ height: 5 }} />
                        </Col>
                    );
                })}
            </Row>

            {/* ── Overall completion ───────────────────────────── */}
            <div className="border rounded p-3 bg-light">
                <div className="d-flex justify-content-between mb-2">
                    <span className="fw-medium">Overall Completion</span>
                    <span className="fw-bold text-success">{progress}%</span>
                </div>
                <ProgressBar now={progress} variant="success" style={{ height: 8 }} className="rounded-pill" />
                <div className="d-flex justify-content-between mt-2">
                    <small className="text-muted">{done} of {total} works completed or closed</small>
                    <small className="text-muted">{total - done} remaining</small>
                </div>
            </div>

        </CardBody>
    </Card>
);

export default StatisticsSection;