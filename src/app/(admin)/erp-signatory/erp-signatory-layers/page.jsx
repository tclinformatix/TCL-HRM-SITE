'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Card, Row, Col } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  ModuleGuard,
  PageTitle,
  CrudTabTable,
  AppButton,
  IconifyIcon,
  GlobalDropdown,
  UniversalSearchableDropdown,
  ModuleActionModals,
  useFeaturePermissions,
  useCompanySolver,
  useUrlFilter,
  useRecordActions,
  normalizePaginatedResponse,
} from '@/core';
import { signatoryEngineApi } from '../erp-signatory-engine/utils/signatoryEngineApi';
import {
  SIGNATORY_LAYER_CONFIG,
  SIGNATORY_LAYER_TAB_CONFIG,
} from './config/module.config';
import { signatoryLayerApi } from './utils/signatoryLayerApi';
import { useSignatoryLayerTableConfig } from './hooks/useSignatoryLayerTableConfig';
import CreateLayerModal from './modals/CreateLayerModal';
import EditLayerModal from './modals/EditLayerModal';
import ViewLayerModal from './modals/ViewLayerModal';

export default function SignatoryLayersStandalonePage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    SIGNATORY_LAYER_CONFIG,
    SIGNATORY_LAYER_CONFIG.actions
  );

  const {
    companies,
    companyId,
    handleCompanyChange,
    loading: companyLoading,
  } = useCompanySolver({
    utilsApi: signatoryEngineApi.getUtils,
    syncUrl: true,
    autoSelectSingle: true,
    autoSelectFirst: true,
  });

  const [selectedEngineId, setSelectedEngineId] = useUrlFilter('engine_pk', '');
  const [viewingLayer, setViewingLayer] = useState(null);

  // Fetch available engines for the active company (fixes legacy bug where utils never returned engines)
  const { data: enginesRaw, isLoading: enginesLoading } = useQuery({
    queryKey: ['erp-signatory-engine', 'standalone-selector', companyId],
    queryFn: () => signatoryEngineApi.get({ company_id: companyId, page_size: 100 }),
    enabled: Boolean(companyId && can?.view),
  });

  const engines = useMemo(
    () => normalizePaginatedResponse(enginesRaw).results,
    [enginesRaw]
  );

  // Clear stale engine selection if company switches and the engine no longer belongs to it
  useEffect(() => {
    if (!enginesLoading && selectedEngineId && engines.length > 0) {
      const exists = engines.some((e) => String(e.id) === String(selectedEngineId));
      if (!exists) {
        setSelectedEngineId('');
      }
    }
  }, [engines, enginesLoading, selectedEngineId, setSelectedEngineId]);

  const selectedEngine = useMemo(() => {
    if (!selectedEngineId) return null;
    const found = engines.find((e) => String(e.id) === String(selectedEngineId));
    if (!found) return null;
    return {
      ...found,
      company_id: found.company_id || found.company || companyId,
    };
  }, [engines, selectedEngineId, companyId]);

  const engineOptions = useMemo(
    () =>
      engines.map((engine) => ({
        value: String(engine.id),
        label: engine.task_type
          ? `${engine.name} — ${engine.task_type}`
          : engine.name,
      })),
    [engines]
  );

  const handleViewLayer = useCallback((row) => {
    setViewingLayer(row);
  }, []);

  const { columns } = useSignatoryLayerTableConfig({
    onViewSignatories: handleViewLayer,
  });

  const buildRowActions = useMemo(
    () => (defaultActions) => [
      {
        key: 'view',
        label: 'View Signatories',
        icon: 'solar:eye-broken',
        variant: 'info',
        onClick: handleViewLayer,
      },
      ...defaultActions,
    ],
    [handleViewLayer]
  );

  const modelHistoryActions = useRecordActions({
    modelName: SIGNATORY_LAYER_CONFIG.modelName,
    modelHistoryApiFn: signatoryLayerApi.getModelHistory,
  });

  const canModelHistory = Boolean(
    can?.auditViewModel || can?.audit_view_model || can?.['audit-view-model']
  );

  return (
    <ModuleGuard
      config={SIGNATORY_LAYER_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
    >
      <PageTitle
        title={SIGNATORY_LAYER_CONFIG.title}
        subName={SIGNATORY_LAYER_CONFIG.subName}
        actions={
          canModelHistory ? (
            <AppButton
              size="sm"
              variant="outline-secondary"
              icon="solar:history-broken"
              onClick={() => modelHistoryActions.openModelHistory()}
            >
              Audit History
            </AppButton>
          ) : null
        }
      />

      <Card className="border shadow-none mb-3">
        <Card.Body className="p-3">
          <Row className="g-3 align-items-end">
            {companies.length > 1 && (
              <Col md={5} lg={4}>
                <GlobalDropdown
                  type="company"
                  utilsApi={signatoryEngineApi.getUtils}
                  label="Company"
                  value={companyId}
                  onChange={(val) => {
                    handleCompanyChange(val);
                    setSelectedEngineId('');
                  }}
                  isClearable={false}
                  disabled={companyLoading}
                />
              </Col>
            )}
            <Col md={companies.length > 1 ? 7 : 6} lg={companies.length > 1 ? 8 : 6}>
              <UniversalSearchableDropdown
                label="Signatory Engine"
                placeholder={
                  !companyId
                    ? 'Select a company first...'
                    : enginesLoading
                    ? 'Loading signatory engines...'
                    : 'Select a signatory engine...'
                }
                options={engineOptions}
                value={selectedEngineId}
                onChange={(e) => {
                  const nextVal = e && e.target ? e.target.value : e;
                  setSelectedEngineId(nextVal || '');
                }}
                disabled={!companyId || enginesLoading}
                isClearable={true}
              />
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {selectedEngine ? (
        <CrudTabTable
          config={SIGNATORY_LAYER_TAB_CONFIG}
          api={signatoryLayerApi}
          parentRecord={selectedEngine}
          columns={columns}
          rowActions={buildRowActions}
          CreateModal={CreateLayerModal}
          EditModal={EditLayerModal}
          colProps={false}
        />
      ) : (
        <Card className="border shadow-none">
          <Card.Body className="text-center py-5 text-muted">
            <IconifyIcon
              icon="solar:layers-minimalistic-broken"
              className="fs-36 text-primary opacity-75 mb-2"
            />
            <div className="fw-semibold text-dark mb-1">Select a Signatory Engine</div>
            <div className="fs-13">
              Choose an approval engine above to view and manage its sequential signatory layers.
            </div>
          </Card.Body>
        </Card>
      )}

      <ViewLayerModal
        show={Boolean(viewingLayer)}
        onHide={() => setViewingLayer(null)}
        layer={viewingLayer}
      />

      <ModuleActionModals recordActions={modelHistoryActions} />
    </ModuleGuard>
  );
}
