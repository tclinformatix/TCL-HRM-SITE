'use client';

import { Suspense, useEffect, useMemo } from 'react';
import { Col } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  CrudListPage,
  UniversalSearchableDropdown,
  normalizePaginatedResponse,
  useCrudList,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import InfoAlert from '@/components/ui/InfoAlert';
import { signatoryEngineApi } from '../erp-signatory-engine/utils/signatoryEngineApi';
import { signatoryLayerApi } from './utils/signatoryLayerApi';
import { SIGNATORY_LAYER_CONFIG } from './config/module.config';
import { SIGNATORY_LAYER_DETAIL_CONFIG } from './config/detail.config';
import { buildSignatoryLayerFormConfig } from './config/form.config';
import { useSignatoryLayerTableConfig } from './hooks/useSignatoryLayerTableConfig';

function SignatoryLayersContent() {
  const scopedLayerApi = useMemo(
    () => ({
      ...signatoryLayerApi,
      get: (params) => {
        if (!params?.engine_pk) {
          return Promise.resolve({ results: [], count: 0 });
        }
        return signatoryLayerApi.get(params);
      },
    }),
    []
  );

  const crud = useCrudList(SIGNATORY_LAYER_CONFIG, scopedLayerApi, {
    extraFilterKeys: ['engine_pk'],
  });

  const selectedEngineId = crud.filterValues?.engine_pk || '';

  const { data: enginesRaw, isLoading: enginesLoading } = useQuery({
    queryKey: ['erp-signatory-engine', 'standalone-selector', crud.company],
    queryFn: () => signatoryEngineApi.get({ company_id: crud.company, page_size: 100 }),
    enabled: Boolean(crud.company && crud.can?.view),
  });

  const engines = useMemo(
    () => normalizePaginatedResponse(enginesRaw).results,
    [enginesRaw]
  );

  const handleFilterChange = crud.handleFilterChange;

  // Clear stale engine selection if company switches and the engine no longer belongs to it
  useEffect(() => {
    if (!enginesLoading && selectedEngineId && engines.length > 0) {
      const exists = engines.some((e) => String(e.id) === String(selectedEngineId));
      if (!exists) {
        handleFilterChange('engine_pk', '');
      }
    }
  }, [engines, enginesLoading, selectedEngineId, handleFilterChange]);

  const selectedEngine = useMemo(() => {
    if (!selectedEngineId) return null;
    const found = engines.find((e) => String(e.id) === String(selectedEngineId));
    if (!found) return null;
    return {
      ...found,
      company_id: found.company_id || found.company || crud.company,
    };
  }, [engines, selectedEngineId, crud.company]);

  const engineOptions = useMemo(
    () =>
      engines.map((engine) => ({
        value: String(engine.id),
        label: engine.task_type ? `${engine.name} — ${engine.task_type}` : engine.name,
      })),
    [engines]
  );

  const formConfig = useMemo(
    () =>
      buildSignatoryLayerFormConfig({
        companyId: crud.company,
        engine: selectedEngine,
        utilsApi: signatoryLayerApi.getUtils,
      }),
    [crud.company, selectedEngine]
  );

  const { columns } = useSignatoryLayerTableConfig();

  return (
    <CrudListPage
      config={SIGNATORY_LAYER_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={formConfig}
      detailConfig={SIGNATORY_LAYER_DETAIL_CONFIG}
      canCreate={Boolean(crud.can?.create && selectedEngine)}
      createLabel="Create Layer"
      titleIcon="solar:layers-minimalistic-broken"
      tableTitle="Approval Layers"
      defaultCollapsedFilters={false}
      extraFilters={
        <Col xs={12} sm={6} md={5} lg={4}>
          <UniversalSearchableDropdown
            label="Signatory Engine"
            placeholder={
              !crud.company
                ? 'Select a company first...'
                : enginesLoading
                ? 'Loading signatory engines...'
                : 'Select a signatory engine...'
            }
            options={engineOptions}
            value={selectedEngineId}
            onChange={(e) => {
              const nextVal = e && e.target ? e.target.value : e;
              handleFilterChange('engine_pk', nextVal || '');
            }}
            disabled={!crud.company || enginesLoading}
            isClearable={true}
          />
        </Col>
      }
      beforeTable={
        !selectedEngine ? (
          <InfoAlert className="mb-3">
            <strong>Select a Signatory Engine:</strong> Choose an approval engine in the filter
            above to view and manage its sequential signatory layers.
          </InfoAlert>
        ) : null
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        emptyText: !selectedEngine
          ? 'Select a signatory engine to load approval layers.'
          : SIGNATORY_LAYER_CONFIG.emptyText,
        selectCompanyText: 'Select A Company To Load Signatory Layers.',
      }}
    />
  );
}

export default function SignatoryLayersStandalonePage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="ERP Signatory"
          title="ERP Signatory Layers"
          message="Loading signatory layers..."
        />
      }
    >
      <SignatoryLayersContent />
    </Suspense>
  );
}
