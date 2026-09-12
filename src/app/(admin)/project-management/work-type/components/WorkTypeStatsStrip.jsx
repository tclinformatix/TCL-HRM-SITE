'use client';

import { useEffect, useState } from 'react';
import { Card, Col, ProgressBar, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useUrlFilter from '@/hooks/useUrlFilter';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import { workTypeApi } from '../utils/workTypeApi';

const StatTile = ({ label, value, bg, icon }) => (
    <Col xs={6} sm={4} md={4}>
        <div className="border rounded text-center py-2 px-1 h-100">
            <div className={`fw-bold fs-4 text-${bg} d-flex align-items-center justify-content-center gap-1`}>
                <IconifyIcon icon={icon} className="fs-16" />
                {value}
            </div>
            <small className="text-muted">{label}</small>
        </div>
    </Col>
);

const WorkTypeStatsStrip = ({ companyId, projectCode, isOpen = true, onClose, refreshTrigger }) => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!companyId) {
            setStats(null);
            return;
        }
        let cancelled = false;
        setLoading(true);
        workTypeApi
            .getStats({ company_id: companyId, project_code: projectCode || undefined })
            .then((res) => {
                if (!cancelled) setStats(res);
            })
            .catch(() => {
                if (!cancelled) setStats(null);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [companyId, projectCode, refreshTrigger]);

    if (!companyId || (!loading && !stats)) return null;

    const total = stats?.total_work_types ?? 0;
    const withBreakdowns = stats?.with_breakdowns ?? 0;
    const withoutBreakdowns = stats?.without_breakdowns ?? 0;
    const coveragePct = total > 0 ? Math.round((withBreakdowns / total) * 100) : 0;

    return (
        <SmoothCollapse in={isOpen}>
            <Card className="mb-3 border shadow-sm">
            {onClose && (
                <Card.Header className="d-flex justify-content-between align-items-center py-2 px-3 bg-transparent border-bottom">
                    <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:chart-2-bold" className="text-primary fs-18" />
                        <span className="fw-semibold text-dark fs-14">Work Type Analytics</span>
                    </div>
                    <button
                        type="button"
                        className="btn btn-link p-1 text-muted hover-danger text-decoration-none d-flex align-items-center"
                        onClick={onClose}
                        title="Close Analytics"
                    >
                        <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                    </button>
                </Card.Header>
            )}
            <Card.Body className="p-3">
                <Row className="g-2 mb-3">
                    <StatTile label="Total Work Types" value={total} bg="primary" icon="solar:layers-bold-duotone" />
                    <StatTile label="With Breakdowns" value={withBreakdowns} bg="success" icon="solar:folder-bold-duotone" />
                    <StatTile label="Without Breakdowns" value={withoutBreakdowns} bg="warning" icon="solar:folder-error-bold-duotone" />
                </Row>
                {total > 0 && (
                    <div>
                        <div className="d-flex justify-content-between mb-1">
                            <small className="text-muted">Breakdown Coverage</small>
                            <small className="text-muted">{coveragePct}%</small>
                        </div>
                        <ProgressBar now={coveragePct} variant="success" style={{ height: 5 }} />
                    </div>
                )}
            </Card.Body>
        </Card>
        </SmoothCollapse>
    );
};

export default WorkTypeStatsStrip;
