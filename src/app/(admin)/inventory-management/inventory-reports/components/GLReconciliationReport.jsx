'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Row, Col, Alert } from 'react-bootstrap';
import Link from 'next/link';
import {
  IconifyIcon,
  ReportExplorerFrame,
  UniversalSearchableDropdown,
  readEventValue,
  showToast,
} from '@/core';
import { glReconciliationApi } from '../../gl-reconciliation/utils/glReconciliationApi';
import ThreeWayBridge from '../../gl-reconciliation/components/ThreeWayBridge';
import VarianceWaterfall from '../../gl-reconciliation/components/VarianceWaterfall';

/**
 * GLReconciliationReport — read-only view of the reconciliation position inside
 * Inventory Reports, powered by ReportExplorerFrame + TanStack Query.
 */
const GLReconciliationReport = ({ companyId, companyOptions, onCompanyChange }) => {
  const {
    data = null,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['inventory-report-gl-recon', companyId],
    queryFn: () => glReconciliationApi.preview(companyId),
    enabled: Boolean(companyId),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (error) {
      showToast(error.message || 'Failed to load GL reconciliation.', 'danger');
    }
  }, [error]);

  return (
    <div className="p-3">
      <ReportExplorerFrame
        title="GL Reconciliation Explorer"
        subtitle="Subledger against the general ledger, with variance decomposition"
        icon="solar:wallet-money-broken"
        onRefresh={companyId ? refetch : undefined}
        refreshing={isFetching}
        loading={Boolean(companyId) && isLoading && !data}
        error={error}
        onRetry={refetch}
        empty={!companyId || (!isLoading && !data)}
        emptyTitle={!companyId ? 'Select a company' : 'No reconciliation data'}
        emptyMessage={
          !companyId
            ? 'Select a company to load GL reconciliation.'
            : 'No reconciliation figures found for this company.'
        }
        headerActions={
          <Link
            href={`/inventory-management/gl-reconciliation?company=${companyId || ''}`}
            className="btn btn-sm btn-soft-primary rounded-3 d-inline-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:scale-broken" className="fs-15" />
            <span>Open Reconciliation Workspace</span>
          </Link>
        }
        filters={
          Array.isArray(companyOptions) && companyOptions.length > 1 ? (
            <Row className="g-2 align-items-end">
              <Col xs={12} sm={6} md={4} className="d-flex">
                <UniversalSearchableDropdown
                  className="w-100"
                  options={companyOptions}
                  value={companyId}
                  label="Company"
                  required
                  isClearable={false}
                  showIcon={false}
                  data-company-filter="true"
                  onChange={(e) => onCompanyChange(readEventValue(e))}
                  placeholder="Select company…"
                />
              </Col>
            </Row>
          ) : null
        }
      >
        {data && (
          <div className="d-flex flex-column gap-3">
            <ThreeWayBridge figures={data.figures} />
            <VarianceWaterfall
              buckets={data.buckets}
              figures={data.figures}
              companyId={companyId}
            />
            <Alert variant="soft-secondary" className="border-0 fs-12 d-flex gap-2 mb-0">
              <IconifyIcon
                icon="solar:info-square-bold"
                className="fs-16 flex-shrink-0 mt-1 text-primary"
              />
              <span>
                This is the live position. To sign a period off, or to raise the correcting
                documents for anything above, use the reconciliation workspace — a reconciliation
                explains the gap and links to the documents that fix it, it never posts a balancing
                entry.
              </span>
            </Alert>
          </div>
        )}
      </ReportExplorerFrame>
    </div>
  );
};

export default GLReconciliationReport;
