'use client';

import { useEffect, useState } from 'react';
import { Col, ProgressBar, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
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

const WorkTypeStatsStrip = ({ companyId, projectCode }) => {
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
    }, [companyId, projectCode]);

    if (!companyId || (!loading && !stats)) return null;

    const total = stats?.total_work_types ?? 0;
    const withBreakdowns = stats?.with_breakdowns ?? 0;
    const withoutBreakdowns = stats?.without_breakdowns ?? 0;
    const coveragePct = total > 0 ? Math.round((withBreakdowns / total) * 100) : 0;

    return (
        <>
            <Row className="g-2 mb-3">
                <StatTile label="Total Work Types" value={total} bg="primary" icon="solar:layers-bold-duotone" />
                <StatTile label="With Breakdowns" value={withBreakdowns} bg="success" icon="solar:folder-bold-duotone" />
                <StatTile label="Without Breakdowns" value={withoutBreakdowns} bg="warning" icon="solar:folder-error-bold-duotone" />
            </Row>
            {total > 0 && (
                <div className="mb-3">
                    <div className="d-flex justify-content-between mb-1">
                        <small className="text-muted">Breakdown Coverage</small>
                        <small className="text-muted">{coveragePct}%</small>
                    </div>
                    <ProgressBar now={coveragePct} variant="success" style={{ height: 5 }} />
                </div>
            )}
        </>
    );
};

export default WorkTypeStatsStrip;
