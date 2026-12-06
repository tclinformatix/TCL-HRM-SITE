'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  GlobalDropdown,
  ModuleGuard,
  PageTitle,
  guideAnchor,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
} from '@/core';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import { PROCUREMENT_ACCOUNTING_CONFIG } from './config/module.config';
import {
  EMPTY_PROCUREMENT_CONFIG,
  PROCUREMENT_ACCOUNTING_CONFIG_SCHEMA,
  toProcurementConfigForm,
  toProcurementConfigPayload,
} from './config/form.config';
import { procurementAccountingConfigApi } from './utils/procurementAccountingConfigApi';
import LoadingState from './components/LoadingState';
import NoCompanySelected from './components/NoCompanySelected';
import ConfigForm from './components/ConfigForm';

export default function ProcurementAccountingConfigPage() {
  const queryClient = useQueryClient();
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    PROCUREMENT_ACCOUNTING_CONFIG
  );

  const {
    companies,
    companyId: company,
    companyLoading: initLoading,
    handleCompanyChange,
  } = useCompanySolver({
    utilsApi: procurementAccountingConfigApi,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({ ...EMPTY_PROCUREMENT_CONFIG });
  const modelHistoryModal = useModal();

  const { data: utilsData, isLoading: utilsLoading } = useQuery({
    queryKey: ['procurement-accounting-config', 'utils', company],
    queryFn: () => procurementAccountingConfigApi.getCompanyUtils(company),
    enabled: Boolean(company && can?.view),
    staleTime: 60 * 1000,
  });

  const {
    data: configData,
    isLoading: configLoading,
    error: configError,
  } = useQuery({
    queryKey: ['procurement-accounting-config', 'config', company],
    queryFn: async () => {
      try {
        return await procurementAccountingConfigApi.getConfig(company);
      } catch (err) {
        // Backend returns 400/404 when no config has been created yet; enter setup mode cleanly
        if (err?.status === 400 || err?.status === 404) {
          return null;
        }
        throw err;
      }
    },
    enabled: Boolean(company && can?.view),
    retry: false,
  });

  const config = configData && configData.id ? configData : null;
  const noAccountingConfig = Boolean(utilsData?.noAccountingConfig);
  const canEditOrCreate = Boolean(can?.update || can?.create);

  useEffect(() => {
    if (!company || configLoading) return;
    if (config) {
      setFormData(toProcurementConfigForm(config));
      setIsEditing(false);
    } else if (!configError) {
      setFormData({ ...EMPTY_PROCUREMENT_CONFIG });
      setIsEditing(canEditOrCreate);
    }
  }, [company, config, configLoading, configError, canEditOrCreate]);

  const accountOptions = useMemo(
    () =>
      (utilsData?.accounts || []).map((acc) => ({
        value: String(acc.id),
        label: `${acc.code} - ${acc.name}`,
      })),
    [utilsData?.accounts]
  );

  const journalOptions = useMemo(
    () =>
      (utilsData?.journal || []).map((j) => ({
        value: String(j.id),
        label: `${j.code} - ${j.name}`,
      })),
    [utilsData?.journal]
  );

  const handleFormChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleCancelEdit = useCallback(() => {
    if (config) {
      setFormData(toProcurementConfigForm(config));
      setIsEditing(false);
    } else {
      showToast('No saved configuration is available to restore.', 'warning');
    }
  }, [config]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (noAccountingConfig) {
        showToast(
          'Company Accounting Configuration must be created before saving procurement accounts.',
          'warning'
        );
        return;
      }
      const parsed = PROCUREMENT_ACCOUNTING_CONFIG_SCHEMA.safeParse(formData);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues?.[0];
        showToast(firstIssue?.message || 'Please check required fields.', 'warning');
        return;
      }

      setSubmitting(true);
      try {
        const payload = toProcurementConfigPayload(parsed.data, company);
        await procurementAccountingConfigApi.setConfig(payload);
        showToast('Procurement accounting configuration saved successfully.', 'success');
        await queryClient.invalidateQueries({
          queryKey: ['procurement-accounting-config', 'config', company],
        });
        setIsEditing(false);
      } catch (err) {
        showToast(err.message || 'Failed to save configuration.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [noAccountingConfig, formData, company, queryClient]
  );

  return (
    <ModuleGuard
      config={PROCUREMENT_ACCOUNTING_CONFIG}
      permissionsLoading={permissionsLoading}
      initLoading={initLoading}
      can={can}
    >
      <PageTitle title="Procurement Accounting Config" />

      <Row>
        <Col xl={12}>
          <Card
            className="border shadow-sm mb-3"
            {...guideAnchor('procurement-accounting-config.company')}
          >
            <Card.Body className="py-3">
              <Row className="align-items-end g-3">
                <Col md={4} sm={6}>
                  <GlobalDropdown
                    type="company"
                    companies={companies}
                    value={company}
                    onChange={handleCompanyChange}
                    disabled={isEditing || configLoading}
                    label="Company"
                    placeholder="Select Company..."
                  />
                </Col>
              </Row>
            </Card.Body>
          </Card>

          {configLoading || utilsLoading ? (
            <LoadingState />
          ) : !company ? (
            <NoCompanySelected />
          ) : (
            <div {...guideAnchor('procurement-accounting-config.form')}>
              <ConfigForm
                formData={formData}
                config={config}
                isEditing={isEditing}
                submitting={submitting}
                canUpdate={canEditOrCreate}
                canAudit={Boolean(can?.auditViewModel)}
                accountOptions={accountOptions}
                journalOptions={journalOptions}
                noAccountingConfig={noAccountingConfig}
                onCancel={handleCancelEdit}
                onEdit={() => setIsEditing(true)}
                onSubmit={handleSubmit}
                onFormChange={handleFormChange}
                onShowHistory={modelHistoryModal.show}
              />
            </div>
          )}
        </Col>
      </Row>

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={procurementAccountingConfigApi.getModelHistory}
      />
    </ModuleGuard>
  );
}
