'use client';

import { useCallback, useState } from 'react';
import { Badge, Card, CardBody, Spinner } from 'react-bootstrap';
import { AppButton, AppModal, IconifyIcon, showToast } from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import formatDateText from '@/utils/formatDateText';
import { insightApi } from './aiApi';

const SEVERITY = {
  critical: 'danger',
  high: 'danger',
  medium: 'warning',
  low: 'info',
  info: 'secondary',
};

const STATUS_VARIANT = {
  new: 'primary',
  acknowledged: 'info',
  actioned: 'success',
  dismissed: 'secondary',
};

/**
 * InsightInbox — early-warning insights card list with detail AppModal and
 * acknowledge / mark actioned / dismiss lifecycle actions.
 */
export default function InsightInbox({ insights = [], loading = false, onChanged }) {
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actingId, setActingId] = useState(null);

  const openDetail = useCallback(async (id) => {
    setDetailLoading(true);
    setDetail({ id });
    try {
      const d = await insightApi.get(id);
      setDetail(d?.data || d);
    } catch (err) {
      showToast(err?.message || 'Failed to load insight.', 'danger');
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const act = useCallback(
    async (verb, id) => {
      setActingId(id);
      try {
        await insightApi[verb](id);
        showToast(
          `Insight ${verb === 'acknowledge' ? 'acknowledged' : verb === 'action' ? 'marked actioned' : 'dismissed'}.`,
          'success'
        );
        onChanged?.();
        if (detail?.id === id) setDetail(null);
      } catch (err) {
        showToast(err?.message || 'Action failed.', 'danger');
      } finally {
        setActingId(null);
      }
    },
    [detail, onChanged]
  );

  if (loading) {
    return (
      <div className="text-center py-4 text-muted">
        <Spinner animation="border" size="sm" />
      </div>
    );
  }

  if (insights.length === 0) {
    return (
      <InfoAlert variant="info" className="mb-0">
        <IconifyIcon icon="solar:check-circle-broken" className="text-success me-1" />
        No open early-warnings. Insights appear here when a prediction trips a configured alert
        rule.
      </InfoAlert>
    );
  }

  const canActDetail = Boolean(
    detail?.title && (detail.status === 'new' || detail.status === 'acknowledged')
  );

  return (
    <>
      <div className="d-flex flex-column gap-2">
        {insights.map((ins) => {
          const variant = SEVERITY[String(ins.severity || 'low').toLowerCase()] || 'info';
          const isOpen = ins.status === 'new' || ins.status === 'acknowledged';
          return (
            <Card key={ins.id} className={`border border-${variant}-subtle`}>
              <CardBody className="p-2 px-3">
                <div className="d-flex align-items-start gap-2">
                  <IconifyIcon
                    icon="solar:danger-triangle-broken"
                    className={`text-${variant} fs-18 mt-1`}
                  />
                  <div className="flex-grow-1">
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="fw-semibold fs-13">{ins.title}</span>
                      <Badge bg={variant} className="text-capitalize">
                        {ins.severity}
                      </Badge>
                      <Badge
                        bg={STATUS_VARIANT[ins.status] || 'secondary'}
                        className="text-capitalize"
                      >
                        {ins.status}
                      </Badge>
                      {ins.insight_type && (
                        <span className="text-muted small text-capitalize">
                          · {String(ins.insight_type).replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                    <div className="text-muted small mt-1">
                      {ins.category && (
                        <span className="text-capitalize me-2">
                          {String(ins.category).replace(/_/g, ' ')}
                        </span>
                      )}
                      {ins.created_at && <span>{formatDateText(ins.created_at)}</span>}
                    </div>
                  </div>
                  <div className="d-flex gap-1 flex-shrink-0">
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:eye-broken"
                      onClick={() => openDetail(ins.id)}
                      title="View"
                    />
                    {isOpen && (
                      <>
                        {ins.status === 'new' && (
                          <AppButton
                            variant="soft-info"
                            size="sm"
                            icon="solar:check-read-broken"
                            loading={actingId === ins.id}
                            onClick={() => act('acknowledge', ins.id)}
                            title="Acknowledge"
                          />
                        )}
                        <AppButton
                          variant="soft-success"
                          size="sm"
                          icon="solar:check-circle-broken"
                          loading={actingId === ins.id}
                          onClick={() => act('action', ins.id)}
                          title="Mark Actioned"
                        />
                        <AppButton
                          variant="soft-danger"
                          size="sm"
                          icon="solar:close-circle-broken"
                          loading={actingId === ins.id}
                          onClick={() => act('dismiss', ins.id)}
                          title="Dismiss"
                        />
                      </>
                    )}
                  </div>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <AppModal
        show={Boolean(detail)}
        onHide={() => setDetail(null)}
        size="lg"
        title="Insight Detail"
        hideFooter={!canActDetail}
        cancelLabel="Close"
        extraFooterContent={
          canActDetail ? (
            <div className="d-flex gap-2">
              {detail.status === 'new' && (
                <AppButton
                  variant="soft-info"
                  size="sm"
                  icon="solar:check-read-broken"
                  loading={actingId === detail.id}
                  onClick={() => act('acknowledge', detail.id)}
                >
                  Acknowledge
                </AppButton>
              )}
              <AppButton
                variant="soft-success"
                size="sm"
                icon="solar:check-circle-broken"
                loading={actingId === detail.id}
                onClick={() => act('action', detail.id)}
              >
                Mark Actioned
              </AppButton>
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:close-circle-broken"
                loading={actingId === detail.id}
                onClick={() => act('dismiss', detail.id)}
              >
                Dismiss
              </AppButton>
            </div>
          ) : null
        }
      >
        {detailLoading || !detail?.title ? (
          <div className="text-center py-4 text-muted">
            <Spinner animation="border" size="sm" />
          </div>
        ) : (
          <>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <h6 className="mb-0 fw-semibold">{detail.title}</h6>
              <Badge
                bg={SEVERITY[String(detail.severity || 'low').toLowerCase()] || 'info'}
                className="text-capitalize"
              >
                {detail.severity}
              </Badge>
              <Badge
                bg={STATUS_VARIANT[detail.status] || 'secondary'}
                className="text-capitalize"
              >
                {detail.status}
              </Badge>
            </div>
            {detail.narrative && <p className="text-dark">{detail.narrative}</p>}
            {Array.isArray(detail.drivers) && detail.drivers.length > 0 && (
              <div className="mb-3">
                <div
                  className="text-muted text-uppercase fw-semibold mb-1"
                  style={{ fontSize: '0.66rem' }}
                >
                  Drivers
                </div>
                <ul className="mb-0 ps-3">
                  {detail.drivers.map((d, i) => (
                    <li key={i} className="small">
                      {typeof d === 'string' ? d : d.label || d.name || JSON.stringify(d)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {Array.isArray(detail.recommended_actions) &&
              detail.recommended_actions.length > 0 && (
                <div className="mb-2">
                  <div
                    className="text-muted text-uppercase fw-semibold mb-1"
                    style={{ fontSize: '0.66rem' }}
                  >
                    Recommended Actions <span className="text-muted">(advisory)</span>
                  </div>
                  <ul className="mb-0 ps-3">
                    {detail.recommended_actions.map((a, i) => (
                      <li key={i} className="small">
                        {typeof a === 'string' ? a : a.action || JSON.stringify(a)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            <div className="text-muted small mt-3">
              {detail.confidence != null && (
                <span className="me-3">Confidence: {detail.confidence}</span>
              )}
              {detail.handled_at && <span>Handled {formatDateText(detail.handled_at)}</span>}
            </div>
          </>
        )}
      </AppModal>
    </>
  );
}
