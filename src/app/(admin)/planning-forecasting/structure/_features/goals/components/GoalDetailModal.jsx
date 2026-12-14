'use client';

import React, { useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { AppModal, IconifyIcon, formatDate, showToast } from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import { strategicGoalApi } from '../../../utils/structureApi';

const GoalDetailModal = ({ show, onHide, goalId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!show || !goalId) return;
    let alive = true;
    setLoading(true);
    strategicGoalApi
      .get(goalId)
      .then((res) => {
        if (alive) setData(res?.data || res);
      })
      .catch((err) => {
        if (!alive) return;
        showToast(err.message || 'Failed to fetch goal details.', 'danger');
        onHide();
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [show, goalId, onHide]);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      loading={loading}
      loadingMessage="Loading goal details…"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:target-broken" className="fs-20" />
          Strategic Goal Details
        </span>
      }
    >
      {data ? (
        <div className="px-1">
          <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom flex-wrap gap-2">
            <div>
              <h4 className="mb-1 text-dark fw-bold">{data.title}</h4>
              <div className="d-flex align-items-center gap-2 text-muted small">
                <span>{data.company_name}</span>
              </div>
            </div>
            <StatusBadge value={data.status} status_display={data.status_display} />
          </div>

          <Row className="g-3">
            <Col md={6}>
              <div className="p-3 bg-light rounded border border-light-subtle h-100">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:chart-broken" className="text-primary" />
                  Target Metrics
                </div>
                <Row className="g-2">
                  <Col xs={6}>
                    <div className="text-muted xs-text">Metric</div>
                    <div className="fw-medium text-dark">{data.target_metric || '—'}</div>
                  </Col>
                  <Col xs={6}>
                    <div className="text-muted xs-text">Target Value</div>
                    <div className="fw-medium text-dark">
                      {data.target_value != null
                        ? `${data.target_value}${data.unit ? ` ${data.unit}` : ''}`
                        : '—'}
                    </div>
                  </Col>
                </Row>
              </div>
            </Col>

            <Col md={6}>
              <div className="p-3 bg-light rounded border border-light-subtle h-100">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:calendar-broken" className="text-primary" />
                  Target Date
                </div>
                <div>
                  <div className="fw-medium text-dark">
                    {data.target_date ? formatDate(data.target_date) : '—'}
                  </div>
                  <div className="text-muted small">Deadline for achieving goal</div>
                </div>
              </div>
            </Col>

            <Col md={12}>
              <div className="p-3 bg-light rounded border border-light-subtle">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:align-left-broken" className="text-primary" />
                  Description
                </div>
                <p className="text-dark mb-0 whitespace-pre-wrap small leading-relaxed">
                  {data.description || 'No description provided.'}
                </p>
              </div>
            </Col>

            <Col md={6}>
              <div className="p-3 bg-light rounded border border-light-subtle h-100">
                <div className="text-muted small fw-semibold text-uppercase mb-1 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary" />
                  Attached Portfolio
                </div>
                <div className="fw-medium text-dark">{data.portfolio_name || '—'}</div>
                {data.portfolio && <div className="text-muted small">ID: {data.portfolio}</div>}
              </div>
            </Col>

            <Col md={6}>
              <div className="p-3 bg-light rounded border border-light-subtle h-100">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:clock-circle-broken" className="text-primary" />
                  Audit Logs
                </div>
                <div className="xs-text text-muted">
                  <div className="mb-1">
                    Created: {data.created_at ? formatDate(data.created_at) : '—'}
                  </div>
                  <div>Updated: {data.updated_at ? formatDate(data.updated_at) : '—'}</div>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-5 text-muted">Failed to load details.</div>
      )}
    </AppModal>
  );
};

export default GoalDetailModal;
