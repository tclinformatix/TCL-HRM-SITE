'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Col, Form, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  GlobalDropdown,
  IconifyIcon,
  UniversalDatePicker,
  applyServerErrors,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import { glReconciliationApi } from '../utils/glReconciliationApi';
import { GL_RECONCILIATION_CONFIG } from '../config/module.config';
import CreateReconciliationModal from './CreateReconciliationModal';
import ThreeWayBridge from './ThreeWayBridge';
import VarianceWaterfall from './VarianceWaterfall';

export function PreviewTab() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(GL_RECONCILIATION_CONFIG, ['view', 'create']);
  const { companyId, handleCompanyChange } = useCompanySolver(glReconciliationApi.getUtils, {
    autoSelectFirst: true,
    syncUrl: true,
    urlKey: 'company_id',
  });

  const [asOf, setAsOf] = useState('');
  const [warehouse, setWarehouse] = useState('');
  const [creating, setCreating] = useState(false);
  const createModal = useModal();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['gl-recon-preview', companyId, asOf, warehouse],
    queryFn: () =>
      glReconciliationApi.preview(companyId, {
        asOf: asOf || undefined,
        warehouse: warehouse || undefined,
      }),
    enabled: Boolean(companyId),
  });

  const handleCreateSubmit = async (payload, form) => {
    setCreating(true);
    try {
      const res = await glReconciliationApi.create(payload);
      showToast('Reconciliation opened and decomposed.', 'success');
      createModal.hide();
      await queryClient.invalidateQueries({ queryKey: [GL_RECONCILIATION_CONFIG.featureName] });
      const createdId = res?.data?.id || res?.id;
      if (createdId) {
        router.push(
          `/inventory-management/gl-reconciliation/${createdId}${
            companyId ? `?company_id=${encodeURIComponent(companyId)}` : ''
          }`
        );
      }
    } catch (err) {
      if (!applyServerErrors(err, form?.setError)) {
        showToast(err?.message || 'Failed to open the reconciliation.', 'danger');
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="px-3 pb-3">
      <FilterContainer activeFilterCount={0} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4} className="d-flex">
            <GlobalDropdown
              className="w-100"
              type="company"
              utilsApi={glReconciliationApi.getUtils}
              value={companyId}
              onChange={(e) => {
                setWarehouse('');
                handleCompanyChange(e.target.value);
              }}
              label="Company"
              placeholder="Select company…"
            />
          </Col>

          <Col xs={12} sm={6} md={3}>
            <Form.Label className="fs-13 fw-semibold">Cut-off date</Form.Label>
            <UniversalDatePicker
              type="date"
              value={asOf}
              onChange={(e) => setAsOf(e.target.value)}
              disabled={!companyId}
            />
          </Col>

          <Col xs={12} sm={6} md={3}>
            <GlobalDropdown
              className="w-100"
              type="erp_inv_adj_warehouse"
              utilsApi={glReconciliationApi.getUtils}
              companyId={companyId}
              value={warehouse}
              label="Warehouse"
              onChange={(e) => setWarehouse(e.target.value)}
              placeholder="All warehouses"
              disabled={!companyId}
            />
          </Col>

          <Col xs={12} sm={6} md={2} className="d-flex gap-2">
            <AppButton
              variant="soft-secondary"
              className="rounded-3 w-100"
              onClick={() => refetch()}
              disabled={!companyId || isFetching}
            >
              <IconifyIcon icon="solar:refresh-broken" className="fs-16 me-1" />
              Refresh
            </AppButton>
          </Col>
        </Row>
      </FilterContainer>

      {!companyId ? (
        <div className="text-center py-5 text-muted">
          Select a company to run the reconciliation preview.
        </div>
      ) : isLoading && !data ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm me-2" /> Rebuilding both sides…
        </div>
      ) : data ? (
        <div className="d-flex flex-column gap-3">
          <ThreeWayBridge figures={data.figures} />

          {can?.create && (
            <div className="d-flex justify-content-end">
              <AppButton variant="primary" className="rounded-3" onClick={createModal.show}>
                <IconifyIcon icon="solar:scale-broken" className="fs-16 me-1" />
                Open a period reconciliation
              </AppButton>
            </div>
          )}

          <VarianceWaterfall
            buckets={data.buckets}
            figures={data.figures}
            companyId={companyId}
          />
        </div>
      ) : (
        <div className="text-center py-5 text-muted">No data.</div>
      )}

      <CreateReconciliationModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateSubmit}
        companyId={companyId}
        submitting={creating}
      />
    </div>
  );
}

export default PreviewTab;
