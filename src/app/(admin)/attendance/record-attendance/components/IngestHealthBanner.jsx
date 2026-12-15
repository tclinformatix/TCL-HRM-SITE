'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Alert, Collapse } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppButton, IconifyIcon, guideAnchor } from '@/core';
import { attendanceRecordApi } from '../utils/attendanceRecordApi';

const SEVERITY_STYLES = {
  critical: {
    variant: 'danger',
    icon: 'solar:danger-triangle-bold',
    label: 'Attendance sync is not running',
  },
  warning: {
    variant: 'warning',
    icon: 'solar:shield-warning-broken',
    label: 'Attendance sync is falling behind',
  },
};

const REFRESH_MS = 2 * 60 * 1000;

/**
 * Surfaces a stalled BioTime attendance sync banner on page load (and refreshes every 2m).
 * Silent when healthy or if the advisory health check fails. Re-surfaces if health or severity changes.
 */
export default function IngestHealthBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const prevStateKeyRef = useRef(null);

  const { data: health } = useQuery({
    queryKey: ['record-attendance', 'ingest-health'],
    queryFn: () => attendanceRecordApi.getIngestHealth(),
    refetchInterval: REFRESH_MS,
    retry: false,
    staleTime: 60 * 1000,
  });

  const observedStateKey = health
    ? health.healthy
      ? 'healthy'
      : health.severity || 'warning'
    : null;

  useEffect(() => {
    if (
      observedStateKey &&
      prevStateKeyRef.current !== null &&
      prevStateKeyRef.current !== observedStateKey
    ) {
      setDismissed(false);
    }
    if (observedStateKey) {
      prevStateKeyRef.current = observedStateKey;
    }
  }, [observedStateKey]);

  if (!health || health.healthy || dismissed) {
    return null;
  }

  const style = SEVERITY_STYLES[health.severity] || SEVERITY_STYLES.warning;
  const affected = (health.companies || []).filter((c) => c.severity !== 'ok');

  return (
    <Alert
      {...guideAnchor('record-attendance.health')}
      variant={style.variant}
      className="d-flex align-items-start gap-2 mb-3"
      onClose={() => setDismissed(true)}
      dismissible
    >
      <IconifyIcon icon={style.icon} className="fs-20 flex-shrink-0 mt-1" />
      <div className="flex-grow-1">
        <div className="fw-semibold">{style.label}</div>
        <div className="fs-13">
          {affected.length === 1
            ? affected[0].detail
            : `${affected.length} companies are not ingesting attendance normally.`}
        </div>

        <div className="fs-12 mt-1 text-body-secondary">
          Attendance shown below may be missing recent punches until this is resolved.
        </div>

        {affected.length > 0 && (
          <>
            <AppButton
              variant="link"
              size="sm"
              className="p-0 mt-1 text-decoration-none fw-medium"
              style={{ height: 'auto' }}
              onClick={() => setShowDetail((open) => !open)}
              aria-expanded={showDetail}
            >
              {showDetail ? 'Hide details' : 'Show details'}
            </AppButton>

            <Collapse in={showDetail}>
              <div className="mt-2">
                {affected.map((company) => (
                  <div key={company.company_id} className="mb-2">
                    <div className="fw-semibold fs-13">{company.company_name}</div>
                    <div className="fs-12 text-body-secondary">
                      Last poll {company.last_poll_age} · last reconcile{' '}
                      {company.last_reconcile_age} · {company.punches_today} punch(es) today
                    </div>
                    <ul className="mb-0 ps-3 fs-12">
                      {(company.issues || []).map((issue) => (
                        <li key={issue.code}>{issue.message}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Collapse>
          </>
        )}
      </div>
    </Alert>
  );
}
