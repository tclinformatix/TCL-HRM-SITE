'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudWorkbenchPage,
  IconifyIcon,
  KpiStrip,
  UniversalSearchableDropdown,
  readEventValue,
  showToast,
  useWorkbenchScope,
} from '@/core';
import InsightPanel from '@/components/planning/InsightPanel';
import { portfolioApi } from '../structure/utils/structureApi';
import { dashboardApi } from '../analytics/utils/dashboardApi';
import { insightApi, toPanelInsight } from '../_features/ai/aiApi';
import { COCKPIT_CONFIG } from './config/module.config';
import PortfolioCard from './components/PortfolioCard';
import CockpitApprovals from './components/CockpitApprovals';
import CockpitQuickLinks from './components/CockpitQuickLinks';

const COCKPIT_COMPANY_SCOPE = {
  utilsApi: () => insightApi.getUtils(),
  urlKey: 'company_id',
  autoSelectFirst: true,
  syncUrl: true,
  required: true,
  isClearable: false,
  clearParamsOnChange: [],
  colProps: { xs: 12, sm: 6, md: 4, lg: 3 },
};

async function fetchCockpitPortfolios(compId) {
  // Tier 4 — full cockpit bundle (preferred)
  const t4 = await dashboardApi.portfolioHealth(compId).catch(() => null);
  if (t4?.portfolios) {
    return {
      tier4: true,
      portfolios: t4.portfolios.map((p) => ({
        portfolio: {
          id: p.portfolio_id,
          name: p.name,
          code: p.code,
          status: p.status,
          owner_name: p.owner_name,
        },
        health: p.health,
        rag: p.rag,
        headline: p.headline,
        projectCount: p.project_count,
        programCount: p.program_count,
        asOfDate: p.as_of_date,
      })),
    };
  }

  // Tier 1 fallback — list portfolios + structure-only health rollup
  const list = await portfolioApi.list(compId);
  const rows = list?.results || [];
  const withHealth = await Promise.all(
    rows.map(async (pf) => {
      const h = await portfolioApi.health(pf.id).catch(() => null);
      return {
        portfolio: pf,
        health: h?.composite ?? h?.health,
        rag: h?.rag,
      };
    })
  );
  return { tier4: false, portfolios: withHealth };
}

function CockpitCanvas({ statusFilter }) {
  const { companyId } = useWorkbenchScope();
  const [viewMode, setViewMode] = useState('grid');

  const {
    data: cockpitData,
    isLoading: loading,
  } = useQuery({
    queryKey: ['planning-cockpit-portfolios', companyId],
    queryFn: () => fetchCockpitPortfolios(companyId),
    enabled: Boolean(companyId),
    staleTime: 30_000,
  });

  const {
    data: insights = [],
    isLoading: insightsLoading,
    refetch: refetchInsights,
  } = useQuery({
    queryKey: ['planning-cockpit-insights', companyId, statusFilter],
    queryFn: async () => {
      const filters = {};
      if (companyId) filters.company_id = companyId;
      if (statusFilter) filters.status = statusFilter;
      const d = await insightApi.list(filters).catch(() => null);
      const list = d?.results || (Array.isArray(d) ? d : []);
      return list.slice(0, 8).map(toPanelInsight);
    },
    enabled: Boolean(companyId),
    staleTime: 20_000,
  });

  const ackInsight = useCallback(
    async (ins) => {
      try {
        await insightApi.acknowledge(ins.id);
        await refetchInsights();
      } catch (err) {
        showToast(err?.message || 'Failed to acknowledge.', 'danger');
      }
    },
    [refetchInsights]
  );

  const dismissInsight = useCallback(
    async (ins) => {
      try {
        await insightApi.dismiss(ins.id);
        await refetchInsights();
      } catch (err) {
        showToast(err?.message || 'Failed to dismiss.', 'danger');
      }
    },
    [refetchInsights]
  );

  const portfolios = useMemo(() => cockpitData?.portfolios || [], [cockpitData]);
  const tier4 = cockpitData ? Boolean(cockpitData.tier4) : true;

  const kpiItems = useMemo(() => {
    const agg = { green: 0, amber: 0, red: 0, unknown: 0 };
    portfolios.forEach(({ rag }) => {
      if (rag) {
        ['green', 'amber', 'red', 'unknown'].forEach((k) => {
          agg[k] += rag[k] ?? 0;
        });
      }
    });
    const projectCount = agg.green + agg.amber + agg.red + agg.unknown;
    const onTrack = agg.green;
    const atRisk = agg.amber + agg.red;

    return [
      {
        key: 'portfolios',
        label: 'Portfolios',
        value: portfolios.length,
        sub: 'Active program containers',
        icon: 'solar:folder-with-files-bold-duotone',
        variant: 'primary',
      },
      {
        key: 'projects',
        label: 'Projects',
        value: projectCount,
        sub: 'Nested project rollups',
        icon: 'solar:case-round-bold-duotone',
        variant: 'info',
      },
      {
        key: 'on_track',
        label: 'On Track',
        value: onTrack,
        sub:
          projectCount > 0
            ? `${Math.round((onTrack / projectCount) * 100)}% of total projects`
            : 'Healthy baseline',
        icon: 'solar:check-circle-bold-duotone',
        variant: 'success',
      },
      {
        key: 'at_risk',
        label: 'At Risk / Off',
        value: atRisk,
        sub: atRisk > 0 ? 'Requires attention' : 'Zero off-track items',
        icon: 'solar:danger-triangle-bold-duotone',
        variant: atRisk > 0 ? 'danger' : 'secondary',
      },
    ];
  }, [portfolios]);

  return (
    <>
      {!tier4 && (
        <div className="p-3 mb-3 rounded-2 border border-info-subtle bg-info-subtle bg-opacity-20 d-flex align-items-center gap-3 shadow-none">
          <IconifyIcon
            icon="solar:info-square-bold-duotone"
            className="text-info fs-18 flex-shrink-0"
          />
          <div className="flex-grow-1 fs-13 text-muted">
            Showing <strong className="text-dark fw-semibold">structure-only health</strong>.
            Schedule and cost indices appear once a project in this portfolio has a baseline and an
            approved budget — open a project and run{' '}
            <strong className="text-dark fw-semibold">Refresh</strong> to compute them.
          </div>
        </div>
      )}

      <div className="mb-3">
        <KpiStrip items={kpiItems} />
      </div>

      <Row className="g-3">
        <Col lg={8}>
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
            <div className="d-flex align-items-center gap-2">
              <h6 className="fw-bold text-dark mb-0 fs-15">Portfolios Overview</h6>
              <span className="badge bg-secondary-subtle text-secondary border rounded-pill fs-11 px-2 py-0.5">
                {portfolios.length}
              </span>
            </div>
            <div className="btn-group btn-group-sm border rounded" role="group" aria-label="View mode">
              <AppButton
                variant={viewMode === 'grid' ? 'primary' : 'light'}
                className="px-2 d-inline-flex align-items-center gap-1"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                style={{ height: 28 }}
              >
                <IconifyIcon icon="solar:widget-2-linear" className="fs-13" />
                <span className="fs-12">Grid</span>
              </AppButton>
              <AppButton
                variant={viewMode === 'list' ? 'primary' : 'light'}
                className="px-2 d-inline-flex align-items-center gap-1"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                title="List view"
                style={{ height: 28 }}
              >
                <IconifyIcon icon="solar:list-linear" className="fs-13" />
                <span className="fs-12">List</span>
              </AppButton>
            </div>
          </div>

          {loading ? (
            <Row className="g-3">
              {[1, 2, 3, 4].map((i) => (
                <Col md={viewMode === 'grid' ? 6 : 12} key={i}>
                  <Card className="border shadow-none placeholder-glow mb-2">
                    <CardBody className="p-3">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="placeholder col-6 rounded" style={{ height: '20px' }} />
                        <span
                          className="placeholder col-3 rounded-pill"
                          style={{ height: '18px' }}
                        />
                      </div>
                      <div className="placeholder col-8 mb-2 rounded" style={{ height: '14px' }} />
                      <div
                        className="placeholder col-12 rounded-pill mt-2"
                        style={{ height: '6px' }}
                      />
                    </CardBody>
                  </Card>
                </Col>
              ))}
            </Row>
          ) : portfolios.length === 0 ? (
            <Card className="border shadow-none">
              <CardBody className="text-center py-5">
                <div className="bg-primary-subtle text-primary rounded-circle d-inline-flex align-items-center justify-content-center p-3 mb-3">
                  <IconifyIcon
                    icon="solar:folder-open-bold-duotone"
                    style={{ fontSize: 40 }}
                  />
                </div>
                <h6 className="fw-bold text-dark mb-1">No Portfolios Found</h6>
                <p className="text-muted mb-3 fs-13">
                  There are no portfolios created for this company yet. Get started by creating your
                  first portfolio.
                </p>
                <Link
                  href="/planning-forecasting/structure"
                  className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1.5 shadow-sm"
                >
                  <IconifyIcon icon="solar:add-circle-linear" className="fs-16" />
                  <span>Go to Portfolios &amp; Programs</span>
                </Link>
              </CardBody>
            </Card>
          ) : viewMode === 'grid' ? (
            <Row className="g-3">
              {portfolios.map((item) => (
                <Col md={portfolios.length === 1 ? 12 : 6} key={item.portfolio.id}>
                  <PortfolioCard
                    portfolioItem={item}
                    viewMode="grid"
                    stretch={portfolios.length > 1}
                  />
                </Col>
              ))}
            </Row>
          ) : (
            <div className="d-flex flex-column gap-2">
              {portfolios.map((item) => (
                <PortfolioCard
                  key={item.portfolio.id}
                  portfolioItem={item}
                  viewMode="list"
                />
              ))}
            </div>
          )}
        </Col>

        <Col lg={4}>
          <div className="d-flex align-items-center justify-content-between mb-2">
            <h6 className="fw-bold text-dark mb-0 fs-15">Insights &amp; Actions</h6>
          </div>

          <InsightPanel
            insights={insights}
            loading={insightsLoading}
            onAck={ackInsight}
            onDismiss={dismissInsight}
            emptyText="No open AI early-warnings across your portfolios."
            title="AI Predictive Early-Warnings"
          />

          <CockpitApprovals />
        </Col>
      </Row>

      <CockpitQuickLinks />
    </>
  );
}

export default function CockpitPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');

  const { data: utilsRes } = useQuery({
    queryKey: ['planning-cockpit-utils'],
    queryFn: () => insightApi.getUtils(),
    staleTime: 60_000,
  });

  const statusOptions = useMemo(() => {
    const status = utilsRes?.status;
    if (Array.isArray(status)) {
      return status.map((s) => (typeof s === 'string' ? { value: s, label: s } : s));
    }
    if (status && typeof status === 'object') {
      return Object.entries(status).map(([val, label]) => ({
        value: val,
        label: String(label),
      }));
    }
    return [];
  }, [utilsRes]);

  const appliedFilters = useMemo(() => {
    if (!statusFilter) return [];
    const match = statusOptions.find((opt) => String(opt.value) === String(statusFilter));
    return [
      {
        key: 'status',
        label: 'AI Insight Status',
        value: match?.label ?? statusFilter,
      },
    ];
  }, [statusFilter, statusOptions]);

  const handleResetFilters = useCallback(() => {
    setStatusFilter('');
  }, []);

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['planning-cockpit-portfolios'] });
    queryClient.invalidateQueries({ queryKey: ['planning-cockpit-insights'] });
  }, [queryClient]);

  return (
    <CrudWorkbenchPage
      config={COCKPIT_CONFIG}
      companyScope={COCKPIT_COMPANY_SCOPE}
      filterCollapsible
      filterDefaultCollapsed={false}
      activeFilterCount={appliedFilters.length}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleResetFilters}
      onClearFilters={handleResetFilters}
      filters={
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={statusFilter}
            label="AI Insight Status"
            onChange={(e) => setStatusFilter(readEventValue(e))}
            placeholder="All Statuses"
            showIcon={false}
            isClearable
            truncateLength={30}
          />
        </Col>
      }
      toolbarActions={
        <>
          <AppButton
            variant="soft-secondary"
            size="sm"
            icon="solar:refresh-circle-broken"
            disabled={!statusFilter}
            onClick={handleResetFilters}
          >
            Reset Filters
          </AppButton>
          <AppButton
            variant="outline-secondary"
            size="sm"
            icon="solar:restart-square-linear"
            onClick={handleRefresh}
          >
            Refresh
          </AppButton>
        </>
      }
    >
      <CockpitCanvas statusFilter={statusFilter} />
    </CrudWorkbenchPage>
  );
}
