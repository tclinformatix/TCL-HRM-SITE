'use client';

import { useEffect, useState } from 'react';
import { Card, Col, ProgressBar, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useUrlFilter from '@/hooks/useUrlFilter';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import { workBreakdownApi } from '../utils/workBreakdownApi';

const StatTile = ({ label, value, bg, icon, onClick, title }) => (
    <Col xs={6} sm={4} md={3}>
        <div
            className={`border rounded text-center py-2 px-1 h-100 ${onClick ? 'stat-tile-clickable' : ''}`}
            onClick={onClick}
            title={title}
            style={onClick ? { cursor: 'pointer', transition: 'all 0.15s ease-in-out' } : undefined}
        >
            <div className={`fw-bold fs-4 text-${bg} d-flex align-items-center justify-content-center gap-1`}>
                <IconifyIcon icon={icon} className="fs-16" />
                {value}
            </div>
            <small className="text-muted">{label}</small>
        </div>
    </Col>
);

const WorkBreakdownStatsStrip = ({ companyId, projectCode, isOpen = true, onClose }) => {
    const patchUrl = useUrlFilter();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!companyId) {
            setStats(null);
            return;
        }
        let cancelled = false;
        setLoading(true);
        workBreakdownApi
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
    }, [companyId, projectCode]);

    if (!companyId || (!loading && !stats)) return null;

    const total = stats?.total_items ?? 0;
    const root = stats?.root_items ?? 0;
    const nested = stats?.nested_items ?? 0;
    const workTypesUsed = stats?.work_types_used ?? 0;
    const nestedPct = total > 0 ? Math.round((nested / total) * 100) : 0;

    return (
        <SmoothCollapse in={isOpen}>
            <Card className="mb-3 border shadow-sm">
            {onClose && (
                <Card.Header className="d-flex justify-content-between align-items-center py-2 px-3 bg-transparent border-bottom">
                    <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:chart-2-bold" className="text-primary fs-18" />
                        <span className="fw-semibold text-dark fs-14">Work Breakdown Analytics</span>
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
                <style>{`
                    .stat-tile-clickable:hover {
                        background-color: var(--bs-light);
                        transform: translateY(-1px);
                        box-shadow: 0 2px 4px rgba(0,0,0,0.05);
                    }
                `}</style>
                <Row className="g-2 mb-3">
                    <StatTile
                        label="Total Items"
                        value={total}
                        bg="primary"
                        icon="solar:widget-4-bold-duotone"
                        onClick={() => patchUrl({ work_type_id: '', parent_id: '', page: '1' })}
                        title="Clear work type & parent filters"
                    />
                    <StatTile
                        label="Root Items"
                        value={root}
                        bg="info"
                        icon="solar:folder-bold-duotone"
                        onClick={() => patchUrl({ parent_id: '', page: '1' })}
                        title="View top-level items"
                    />
                    <StatTile
                        label="Nested Items"
                        value={nested}
                        bg="secondary"
                        icon="solar:folder-with-files-bold-duotone"
                    />
                    <StatTile
                        label="Work Types Used"
                        value={workTypesUsed}
                        bg="success"
                        icon="solar:layers-bold-duotone"
                    />
                </Row>
                {total > 0 && (
                    <div>
                        <div className="d-flex justify-content-between mb-1">
                            <small className="text-muted">Root vs Nested</small>
                            <small className="text-muted">{nestedPct}% nested</small>
                        </div>
                        <ProgressBar now={nestedPct} variant="info" style={{ height: 5 }} />
                    </div>
                )}
            </Card.Body>
        </Card>
        </SmoothCollapse>
    );
};

export default WorkBreakdownStatsStrip;
