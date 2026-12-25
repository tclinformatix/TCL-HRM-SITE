'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import { GlobalDropdown, IconifyIcon, ReportExplorerFrame, formatDate, showToast } from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import { predictionApi, insightApi, AI_TARGETS } from '../../_features/ai/aiApi';
import InsightInbox from '../../_features/ai/InsightInbox';

const SEVERITIES = ['', 'critical', 'high', 'medium', 'low'];
const STATUSES = ['', 'new', 'acknowledged', 'actioned', 'dismissed'];
const STATUS_OPTIONS = STATUSES.filter(Boolean).map((s) => ({
  value: s,
  label: s[0].toUpperCase() + s.slice(1),
}));
const SEVERITY_OPTIONS = SEVERITIES.filter(Boolean).map((s) => ({
  value: s,
  label: s[0].toUpperCase() + s.slice(1),
}));

const AiView = () => {
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('new');
  const [accTarget, setAccTarget] = useState('');

  const {
    data: insightsRes,
    isLoading: loadingInsights,
    error: insightsError,
    refetch: refetchInsights,
  } = useQuery({
    queryKey: ['pf-ai-insights', severity, status],
    queryFn: () => insightApi.list({ severity, status }),
    staleTime: 30_000,
  });

  const {
    data: accRes,
    isLoading: accLoading,
    error: accError,
    refetch: refetchAccuracy,
  } = useQuery({
    queryKey: ['pf-ai-accuracy', accTarget],
    queryFn: () => predictionApi.accuracy({ target: accTarget }),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (accError) {
      showToast(accError.message || 'Failed to load accuracy.', 'danger');
    }
  }, [accError]);

  const insights = useMemo(() => insightsRes?.results || [], [insightsRes]);
  const accuracy = useMemo(() => accRes?.results || [], [accRes]);

  const handleRefresh = () => {
    refetchInsights();
    refetchAccuracy();
  };

  return (
    <ReportExplorerFrame
      title="AI Early-Warning & Forecast Accuracy"
      subtitle="Cross-project early-warning inbox and prediction drift metrics"
      icon="solar:magic-stick-3-broken"
      onRefresh={handleRefresh}
      refreshing={loadingInsights || accLoading}
      error={insightsError || accError}
      onRetry={handleRefresh}
      activeFilterCount={(status !== 'new' ? 1 : 0) + (severity ? 1 : 0) + (accTarget ? 1 : 0)}
      onResetFilters={() => {
        setStatus('new');
        setSeverity('');
        setAccTarget('');
      }}
      filters={
        <Row className="g-2">
          <Col md={3}>
            <Form.Label className="small mb-1">Insight Status</Form.Label>
            <GlobalDropdown
              options={STATUS_OPTIONS}
              value={status || null}
              onChange={(val) => setStatus(val ?? '')}
              placeholder="All statuses"
              showLabel={false}
              isClearable
              searchable={false}
              size="sm"
            />
          </Col>
          <Col md={3}>
            <Form.Label className="small mb-1">Severity</Form.Label>
            <GlobalDropdown
              options={SEVERITY_OPTIONS}
              value={severity || null}
              onChange={(val) => setSeverity(val ?? '')}
              placeholder="All severities"
              showLabel={false}
              isClearable
              searchable={false}
              size="sm"
            />
          </Col>
          <Col md={4}>
            <Form.Label className="small mb-1">Accuracy Target</Form.Label>
            <GlobalDropdown
              options={AI_TARGETS}
              value={accTarget || null}
              onChange={(val) => setAccTarget(val ?? '')}
              placeholder="All targets"
              showLabel={false}
              isClearable
              size="sm"
            />
          </Col>
        </Row>
      }
    >
      <Row>
        <Col lg={7}>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:bell-bing-broken" className="text-danger fs-16" />
            <h6 className="mb-0 fw-semibold me-auto">Early-Warning Inbox</h6>
          </div>
          <InsightInbox insights={insights} loading={loadingInsights} onChanged={refetchInsights} />
        </Col>

        <Col lg={5}>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <IconifyIcon icon="solar:graph-up-broken" className="text-primary fs-16" />
            <h6 className="mb-0 fw-semibold me-auto">Accuracy &amp; Drift</h6>
          </div>
          <Card className="border">
            <CardBody className="p-2">
              {accLoading ? (
                <div className="text-center py-4 text-muted">
                  <Spinner animation="border" size="sm" />
                </div>
              ) : accuracy.length === 0 ? (
                <InfoAlert variant="info" className="mb-0">
                  No accuracy records yet. Accuracy accrues as predictions are evaluated against
                  actuals.
                </InfoAlert>
              ) : (
                <div style={{ maxHeight: 460, overflow: 'auto' }}>
                  <Table responsive hover size="sm" className="align-middle mb-0">
                    <thead className="bg-light-subtle">
                      <tr className="text-muted" style={{ fontSize: '0.72rem' }}>
                        <th>Target</th>
                        <th>Hit-rate</th>
                        <th>MAE</th>
                        <th>Evaluated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accuracy.map((a, i) => (
                        <tr key={a.id || i}>
                          <td className="small fw-medium">{a.target_display || a.target}</td>
                          <td className="small">
                            {a.hit_rate != null ? `${(Number(a.hit_rate) * 100).toFixed(0)}%` : '—'}
                          </td>
                          <td className="small">{a.mae ?? '—'}</td>
                          <td className="small text-muted">
                            {a.evaluated_at ? formatDate(a.evaluated_at) : a.sample_count ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </ReportExplorerFrame>
  );
};

export default AiView;
