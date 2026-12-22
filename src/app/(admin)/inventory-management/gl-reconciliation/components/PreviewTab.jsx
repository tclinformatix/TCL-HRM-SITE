'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudFilterPanel,
  IconifyIcon,
  UniversalDatePicker,
  handleFormError,
  showToast,
  useCompanySolver,
  useModal,
} from '@/core';
import { glReconciliationApi } from '../utils/glReconciliationApi';
import { GL_RECONCILIATION_CONFIG } from '../config/module.config';
import CreateReconciliationModal from './CreateReconciliationModal';
import ThreeWayBridge from './ThreeWayBridge';
import VarianceWaterfall from './VarianceWaterfall';

const PREVIEW_FILTER_CONFIG = {
  filterKeys: ['erp_inv_adj_warehouse'],
};

export function PreviewTab({ can = {} } = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { companies, companyId, handleCompanyChange } = useCompanySolver(
    glReconciliationApi.getUtils,
    {
      autoSelectFirst: true,
      syncUrl: true,
      urlKey: 'company_id',
    }
  );

  const [asOf, setAsOf] = useState('');
  const [warehouse, setWarehouse] = useState('');
  const [creating, setCreating] = useState(false);
  const createModal = useModal();

  const filterValues = useMemo(
    () => ({
      erp_inv_adj_warehouse: warehouse,
      as_of: asOf,
    }),
    [warehouse, asOf]
  );

  const handleFilterChange = useCallback((key, value) => {
    if (key === 'erp_inv_adj_warehouse' || key === 'warehouse') {
      setWarehouse(value || '');
    } else if (key === 'as_of') {
      setAsOf(value || '');
    }
  }, []);

  const handleResetFilters = useCallback(() => {
    setAsOf('');
    setWarehouse('');
  }, []);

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
      handleFormError(err, form, {
        fallbackMessage: 'Failed to open the reconciliation.',
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="pb-3">
      <CrudFilterPanel
        config={PREVIEW_FILTER_CONFIG}
        company={companyId}
        companyOptions={companies}
        onCompanyChange={(val) => {
          setWarehouse('');
          handleCompanyChange(val);
        }}
        filterValues={filterValues}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        utilsApi={glReconciliationApi.getUtils}
        extraFilters={
          <UniversalDatePicker
            label="Cut-off date"
            value={asOf}
            onChange={(e) => setAsOf(e?.target?.value ?? e ?? '')}
            disabled={!companyId}
          />
        }
      />

      <div className="d-flex justify-content-end gap-2 mb-3 flex-wrap">
        {(asOf || warehouse) && (
          <AppButton
            variant="outline-secondary"
            size="sm"
            className="rounded-pill"
            onClick={handleResetFilters}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16 me-1" />
            Reset
          </AppButton>
        )}
        <AppButton
          variant="soft-secondary"
          size="sm"
          className="rounded-pill"
          onClick={() => refetch()}
          disabled={!companyId || isFetching}
        >
          <IconifyIcon icon="solar:refresh-broken" className="fs-16 me-1" />
          Refresh
        </AppButton>
        {can?.create && (
          <AppButton
            variant="primary"
            size="sm"
            className="rounded-pill"
            onClick={createModal.show}
          >
            <IconifyIcon icon="solar:scale-broken" className="fs-16 me-1" />
            Open a period reconciliation
          </AppButton>
        )}
      </div>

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
        submitting={creating}
      />
    </div>
  );
}

export default PreviewTab;
