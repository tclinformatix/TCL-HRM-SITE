'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap';
import {
 IconifyIcon, showToast, useWorkspaceScope,
  formatAmount,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import StatusBadge from '@/components/planning/StatusBadge';
import ApprovalSummary from '@/components/planning/ApprovalSummary';
import { contractApi } from '../../../../construction/utils/constructionApi';
import { wipApi } from '../../../../construction/utils/wipApi';
import WipPositionSection from './components/sections/WipPositionSection';

const ConstructionTab = ({ projectCode: propProjectCode }) => {
  const { projectCode: scopeProjectCode } = useWorkspaceScope();
  const projectCode = propProjectCode || scopeProjectCode;

  const {
    data,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ['project-construction-tab', projectCode],
    queryFn: async () => {
      const [c, w] = await Promise.all([
        contractApi.list({ project_code: projectCode }).catch(() => null),
        wipApi.report({ project_code: projectCode }).catch(() => null),
      ]);
      return {
        contracts: c?.results || [],
        wip: w?.data || w,
      };
    },
    enabled: Boolean(projectCode),
  });

  useEffect(() => {
    if (queryError) {
      showToast(queryError.message || 'Failed to load construction.', 'danger');
    }
  }, [queryError]);

  const contracts = data?.contracts || [];
  const wip = data?.wip ?? null;

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Loading construction…
      </div>
    );
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        <a
          href="/planning-forecasting/construction"
          className="btn btn-sm btn-soft-primary d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:square-arrow-right-up-broken" />
          Open Construction &amp; WIP
        </a>
      </div>

      {contracts.length === 0 ? (
        <InfoAlert variant="info">
          No contract on this project yet. Create one in{' '}
          <strong>Construction &amp; WIP ▸ Contracts</strong>.
        </InfoAlert>
      ) : (
        <Row className="g-3 mb-3">
          {contracts.map((c) => (
            <Col md={6} key={c.id}>
              <Card className="border h-100">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <h6 className="mb-0 fw-semibold">{c.contract_no}</h6>
                      <div className="text-muted small">
                        {c.title} · {c.client_name}
                      </div>
                    </div>
                    <StatusBadge value={c.status} status_display={c.status_display} />
                  </div>
                  <Row>
                    <Col xs={6}>
                      <div
                        className="text-muted text-uppercase fw-semibold"
                        style={{ fontSize: '0.6rem' }}
                      >
                        Contract Value
                      </div>
                      <div className="fw-semibold">
                        {formatAmount(c.contract_value || 0)} {c.currency_code || ''}
                      </div>
                    </Col>
                    <Col xs={6}>
                      <div
                        className="text-muted text-uppercase fw-semibold"
                        style={{ fontSize: '0.6rem' }}
                      >
                        Type
                      </div>
                      <div>{c.contract_type_display || c.contract_type}</div>
                    </Col>
                  </Row>
                  <div className="mt-2">
                    <ApprovalSummary modelName="Contract" objectId={c.id} status={c.status} />
                  </div>
                </CardBody>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <WipPositionSection wip={wip} />
    </>
  );
};

export default ConstructionTab;
