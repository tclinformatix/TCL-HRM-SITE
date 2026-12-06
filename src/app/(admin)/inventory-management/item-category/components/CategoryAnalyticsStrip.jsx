'use client';

import { useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { erpHttp, SmoothCollapse } from '@/core';
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection';
import StatTile from '../../warehouse-management/components/dashboard/StatTile';
import RankedBarChart from '../../warehouse-management/components/dashboard/RankedBarChart';

const fmtInt = (v) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(v || 0));

const ANALYTICS_BASE = '/api/inventory-management/item-analytics/analytics';

/**
 * CategoryAnalyticsStrip — catalogue KPIs and item distribution across categories.
 * Reused by both Item Categories and Item Sub-Categories listing pages.
 */
const CategoryAnalyticsStrip = ({
  companyId,
  title = 'Catalogue Analytics',
  open,
  onToggle,
  onClose,
}) => {
  const isOpen = open !== undefined ? open : true;

  const { data: categories = [], isLoading: catLoading } = useQuery({
    queryKey: ['inv-category-analytics-summary', companyId],
    queryFn: async () => {
      const res = await erpHttp.get(`${ANALYTICS_BASE}/category-summary/`, {
        params: { company_id: companyId },
      });
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled: Boolean(companyId && isOpen),
    staleTime: 60 * 1000,
  });

  const { data: dist = null, isLoading: distLoading } = useQuery({
    queryKey: ['inv-category-analytics-dist', companyId],
    queryFn: () =>
      erpHttp.get(`${ANALYTICS_BASE}/item-type-distribution/`, {
        params: { company_id: companyId },
      }),
    enabled: Boolean(companyId && isOpen),
    staleTime: 60 * 1000,
  });

  const barData = useMemo(
    () =>
      [...categories]
        .sort((a, b) => (b.total_items || 0) - (a.total_items || 0))
        .slice(0, 8)
        .map((c) => ({ label: c.category_name, value: c.total_items, id: c.category_id })),
    [categories]
  );

  if (!companyId) return null;

  const totalItems =
    dist?.total_items ?? categories.reduce((s, c) => s + (c.total_items || 0), 0);
  const loading = (catLoading || distLoading) && categories.length === 0;

  return (
    <SmoothCollapse in={isOpen}>
      <CollapsibleDashboardSection
        title={title}
        icon="solar:chart-square-bold"
        iconVariant="primary"
        storageKey="inv-cat-analytics"
        defaultOpen={open !== undefined ? open : false}
        open={open}
        onToggle={onClose || onToggle}
        loading={loading}
        loadingText="Loading catalogue analytics…"
      >
        <Row className="align-items-stretch g-3">
          <Col md={5} className="d-flex">
            <Row className="g-3 flex-fill">
              <Col sm={6} md={12} xl={6}>
                <StatTile
                  label="Total Categories"
                  value={fmtInt(categories.length)}
                  icon="solar:widget-4-broken"
                  variant="primary"
                  compact
                />
              </Col>
              <Col sm={6} md={12} xl={6}>
                <StatTile
                  label="Total Active Items"
                  value={fmtInt(totalItems)}
                  icon="solar:box-broken"
                  variant="info"
                  compact
                />
              </Col>
              <Col sm={6} md={12} xl={6}>
                <StatTile
                  label="Stock Items"
                  value={fmtInt(dist?.stock_items)}
                  icon="solar:archive-check-broken"
                  variant="success"
                  sub={`${fmtInt(dist?.service_items)} service`}
                  compact
                />
              </Col>
              <Col sm={6} md={12} xl={6}>
                <StatTile
                  label="Producible / Tools"
                  value={`${fmtInt(dist?.producible_items)} / ${fmtInt(dist?.tool_items)}`}
                  icon="solar:shield-check-broken"
                  variant="secondary"
                  compact
                />
              </Col>
            </Row>
          </Col>

          <Col md={7}>
            <RankedBarChart
              title="Items per Category"
              icon="solar:pie-chart-2-broken"
              data={barData}
              color="#4f46e5"
              valueFormatter={fmtInt}
              labelFormatter={fmtInt}
            />
          </Col>
        </Row>
      </CollapsibleDashboardSection>
    </SmoothCollapse>
  );
};

export default CategoryAnalyticsStrip;
