'use client';

import React, { useEffect, useState } from 'react';
import { Card, Col, Row, Badge, Spinner } from 'react-bootstrap';
import Link from 'next/link';
import { IconifyIcon, StatusBadge, formatDateText } from '@/core';
import {
  companyRelationshipApi,
  getRelationshipTypeConfig,
} from '../utils/companyRelationshipApi';

function EntityHeroBox({ badgeText, badgeVariant, shortName, companyId, companyName, subtitle, icon }) {
  return (
    <Col lg={4} md={5} xs={12}>
      <div className="p-3 rounded-3 border bg-body-tertiary h-100 d-flex flex-column justify-content-between">
        <div>
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span
              className={`badge bg-${badgeVariant}-subtle text-${badgeVariant} border border-${badgeVariant}-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill`}
            >
              {badgeText}
            </span>
            {shortName && (
              <span className="badge bg-secondary-subtle text-secondary font-monospace fs-11">
                {shortName}
              </span>
            )}
          </div>
          <div className="d-flex align-items-center gap-3 mt-3">
            <div
              className={`rounded-3 bg-${badgeVariant}-subtle text-${badgeVariant} d-flex align-items-center justify-content-center flex-shrink-0`}
              style={{ width: '46px', height: '46px' }}
            >
              <IconifyIcon icon={icon} className="fs-24" />
            </div>
            <div className="flex-grow-1 min-w-0">
              <Link
                href={`/business-company/company/${companyId}`}
                className="fw-bold fs-15 text-body-emphasis text-primary-hover text-decoration-none d-block text-truncate"
                title={companyName}
              >
                {companyName}
              </Link>
              <span className="text-muted fs-11 d-flex align-items-center gap-1 mt-0.5">
                <IconifyIcon icon="solar:link-linear" className={`fs-12 text-${badgeVariant}`} />
                {subtitle}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Col>
  );
}

export function RelationshipFlowHeroCard({ details }) {
  if (!details) return null;
  const relConfig = getRelationshipTypeConfig(details.relationship_type);

  return (
    <Card className="border shadow-none overflow-hidden mb-0">
      <Card.Header className="bg-body-tertiary border-bottom py-2.5 px-3.5 d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:link-round-angle-bold-duotone" className="text-primary fs-18" />
          <span className="fw-semibold text-body-emphasis fs-13 text-uppercase tracking-wider">
            Inter-Company Relationship Mapping
          </span>
        </div>
        <StatusBadge value={details.is_active ? 'Active' : 'Inactive'} />
      </Card.Header>

      <Card.Body className="p-3.5">
        <Row className="g-3 align-items-stretch">
          <EntityHeroBox
            badgeText="Source Company (From)"
            badgeVariant="primary"
            shortName={details.from_company_short_name}
            companyId={details.from_company}
            companyName={details.from_company_name}
            subtitle="Holding / Originating Entity"
            icon="solar:buildings-3-bold-duotone"
          />

          <Col
            lg={4}
            md={2}
            xs={12}
            className="d-flex flex-column justify-content-center align-items-center text-center py-2"
          >
            <div className="w-100 d-flex flex-column align-items-center justify-content-center gap-2">
              <div className="d-flex align-items-center justify-content-center gap-2 w-100">
                <div className="flex-grow-1 border-top border-secondary-subtle d-none d-lg-block" />
                <Badge
                  bg={`${relConfig?.variant || 'primary'}-subtle`}
                  className={`text-${relConfig?.variant || 'primary'} border border-${
                    relConfig?.variant || 'primary'
                  }-subtle fs-12 px-3 py-1.5 shadow-sm d-inline-flex align-items-center gap-1.5 rounded-pill fw-semibold`}
                >
                  <IconifyIcon icon={relConfig?.icon || 'solar:link-broken'} className="fs-15" />
                  {details.relationship_type_display || relConfig?.label || details.relationship_type}
                </Badge>
                <div className="flex-grow-1 border-top border-secondary-subtle d-none d-lg-block" />
              </div>

              <div className="d-flex flex-wrap align-items-center justify-content-center gap-1.5 fs-11">
                {details.ownership_percentage !== null && details.ownership_percentage !== undefined && (
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace px-2.5 py-0.5 rounded-pill">
                    {Number(details.ownership_percentage).toFixed(2)}% Stake
                  </span>
                )}
                {details.start_date && (
                  <span className="badge bg-secondary-subtle text-body border font-monospace px-2 py-0.5 rounded-pill">
                    Effective: {formatDateText(details.start_date)}
                  </span>
                )}
              </div>
            </div>
          </Col>

          <EntityHeroBox
            badgeText="Target Company (To)"
            badgeVariant="info"
            shortName={details.to_company_short_name}
            companyId={details.to_company}
            companyName={details.to_company_name}
            subtitle="Target / Associated Entity"
            icon="solar:buildings-2-bold-duotone"
          />
        </Row>
      </Card.Body>
    </Card>
  );
}

function NetworkSummaryColumn({ companyName, hierarchy, emptyTopLabel }) {
  return (
    <Col md={6}>
      <div className="p-3 rounded-3 border bg-body-tertiary h-100">
        <div className="fw-bold fs-13 text-body-emphasis mb-2.5 d-flex align-items-center gap-1.5">
          <IconifyIcon icon="solar:buildings-2-bold" className="text-primary fs-16" />
          {companyName} Network
        </div>

        {hierarchy ? (
          <div className="d-flex flex-column gap-2.5 fs-12">
            <div>
              <span className="text-muted d-block mb-1">Parent Holdings:</span>
              {(hierarchy.parent_companies || []).length === 0 ? (
                <span className="text-muted fst-italic">{emptyTopLabel}</span>
              ) : (
                <div className="d-flex flex-wrap gap-1">
                  {hierarchy.parent_companies.map((p, idx) => (
                    <Badge key={idx} bg="secondary-subtle" className="text-body border font-monospace">
                      {p.name} {p.ownership_percentage ? `(${p.ownership_percentage}%)` : ''}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <span className="text-muted d-block mb-1">Subsidiaries:</span>
              {(hierarchy.subsidiaries || []).length === 0 ? (
                <span className="text-muted fst-italic">None</span>
              ) : (
                <div className="d-flex flex-wrap gap-1">
                  {hierarchy.subsidiaries.map((s, idx) => (
                    <Badge
                      key={idx}
                      bg="primary-subtle"
                      className="text-primary border border-primary-subtle font-monospace"
                    >
                      {s.name} {s.ownership_percentage ? `(${s.ownership_percentage}%)` : ''}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <span className="text-muted d-block mb-1">Sister Concerns:</span>
              {(hierarchy.sister_concerns || []).length === 0 ? (
                <span className="text-muted fst-italic">None</span>
              ) : (
                <div className="d-flex flex-wrap gap-1">
                  {hierarchy.sister_concerns.map((sc, idx) => (
                    <Badge
                      key={idx}
                      bg="info-subtle"
                      className="text-info border border-info-subtle font-monospace"
                    >
                      {sc.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <span className="text-muted fs-12">Hierarchy data unavailable</span>
        )}
      </div>
    </Col>
  );
}

export function RelationshipHierarchyNetworkCard({ details }) {
  const [fromHierarchy, setFromHierarchy] = useState(null);
  const [toHierarchy, setToHierarchy] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!details?.from_company || !details?.to_company) return undefined;
    setLoading(true);

    Promise.all([
      companyRelationshipApi.getHierarchy(details.from_company).catch(() => null),
      companyRelationshipApi.getHierarchy(details.to_company).catch(() => null),
    ])
      .then(([fromH, toH]) => {
        if (!cancelled) {
          setFromHierarchy(fromH);
          setToHierarchy(toH);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [details?.from_company, details?.to_company]);

  if (!details) return null;

  return (
    <Card className="border shadow-none mb-0">
      <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between py-2.5 px-3.5">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:branching-paths-down-bold-duotone" className="text-primary fs-18" />
          <span className="fw-semibold text-body-emphasis fs-14">
            Corporate Hierarchy &amp; Related Network
          </span>
        </div>
        {loading && <Spinner animation="border" size="sm" variant="primary" />}
      </Card.Header>
      <Card.Body className="p-3.5">
        <Row className="g-3">
          <NetworkSummaryColumn
            companyName={details.from_company_name}
            hierarchy={fromHierarchy}
            emptyTopLabel="None (Top-level Entity)"
          />
          <NetworkSummaryColumn
            companyName={details.to_company_name}
            hierarchy={toHierarchy}
            emptyTopLabel="None"
          />
        </Row>
      </Card.Body>
    </Card>
  );
}
