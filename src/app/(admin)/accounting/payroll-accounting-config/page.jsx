'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Card, Col, Row, Spinner } from 'react-bootstrap';
import {
  AppButton,
  BackButton,
  CardTabs,
  GlobalDropdown,
  ModuleGuard,
  PageTitle,
  guideAnchor,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
  useTabNavigation,
} from '@/core';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import LoadingComponent from '@/components/ui/LoadingComponent';
import PayrollConfigForm from './components/PayrollConfigForm';
import PayrollReadinessBanner from './components/PayrollReadinessBanner';
import ComponentAccountMapTab from './components/ComponentAccountMapTab';
import { usePayrollComponentCoverage } from './hooks/usePayrollComponentCoverage';
import { payrollAccountingConfigApi } from './utils/payrollAccountingConfigApi';
import { payrollComponentMapApi } from './utils/payrollMapApi';
import { PAYROLL_ACCOUNTING_CONFIG } from './config/module.config';
import { readDropdownVal } from '../_shared/accountingApiUtils';

const CONFIG_FIELDS = [
  'payroll_journal',
  'disbursement_journal',
  'bank_payment_journal',
  'cash_payment_journal',
  'cheque_payment_journal',
  'basic_salary_expense',
  'allowance_expense_default',
  'overtime_expense',
  'bonus_expense',
  'salary_payable',
  'tax_payable',
  'other_deductions_payable_default',
  'mess_fooding_payable',
  'loan_receivable',
  'advance_receivable',
  'payroll_clearing',
  'rounding_account',
  'default_payroll_bank_account',
  'default_cash_account',
  'employee_cost_centers',
  'default_cost_center',
  'auto_create_vouchers',
  'auto_post_vouchers',
  'track_employee_subledger',
];

const buildInitialFormData = (data = null) => {
  const next = {};
  CONFIG_FIELDS.forEach((field) => {
    if (data && data[field] !== undefined && data[field] !== null) {
      next[field] = data[field];
    } else if (field === 'auto_create_vouchers') {
      next[field] = true;
    } else if (
      field === 'auto_post_vouchers' ||
      field === 'track_employee_subledger' ||
      field === 'employee_cost_centers'
    ) {
      next[field] = false;
    } else {
      next[field] = '';
    }
  });
  return next;
};

const PayrollAccountingConfigPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    PAYROLL_ACCOUNTING_CONFIG,
    PAYROLL_ACCOUNTING_CONFIG.listPermissions
  );

  const {
    companies,
    companyId: company,
    selectedCompany,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanySolver({
    utilsApi: () => payrollAccountingConfigApi.getCompanies(),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const { activeTab, setTab: handleTabChange } = useTabNavigation('tab', 'defaults', {
    preserveParams: ['company'],
  });

  const configHistoryModal = useModal();
  const mapHistoryModal = useModal();

  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState(() => buildInitialFormData());

  const canSaveConfig = Boolean(can.create || can.update);

  const { data: utilsRes, isFetching: utilsLoading } = useQuery({
    queryKey: ['payroll-accounting-utils', company],
    enabled: Boolean(company),
    staleTime: 60_000,
    queryFn: () => payrollAccountingConfigApi.getUtils(company),
  });

  const { data: configRes, isFetching: configLoading } = useQuery({
    queryKey: ['payroll-accounting-config', company],
    enabled: Boolean(company),
    staleTime: 30_000,
    queryFn: () => payrollAccountingConfigApi.getConfig(company),
  });

  const { data: statusRes, isFetching: statusLoading } = useQuery({
    queryKey: ['payroll-accounting-status', company],
    enabled: Boolean(company),
    staleTime: 30_000,
    queryFn: () => payrollAccountingConfigApi.getConfigStatus(company),
  });

  const hasSavedConfig = Boolean(configRes && configRes.id);

  useEffect(() => {
    if (!company) {
      setFormData(buildInitialFormData());
      setIsEditing(false);
      return;
    }
    if (configRes && configRes.id) {
      setFormData(buildInitialFormData(configRes));
      setIsEditing(false);
    } else if (!configLoading) {
      setFormData(buildInitialFormData());
      setIsEditing(canSaveConfig);
    }
  }, [company, configRes, configLoading, canSaveConfig]);

  const optionSets = useMemo(() => {
    const accounts = (utilsRes?.accounts || []).map((a) => ({
      value: a.id,
      label: `${a.code} — ${a.name}`,
    }));
    const journals = (utilsRes?.journal || []).map((j) => ({
      value: j.id,
      label: `${j.code || j.short_code || ''} ${j.name}`.trim(),
    }));
    const bank_accounts = (utilsRes?.bank_accounts || []).map((b) => ({
      value: b.id,
      label: `${b.account_name} (${b.account_number})`,
    }));
    return { accounts, journals, bank_accounts };
  }, [utilsRes]);

  const hrmCompanyId = selectedCompany?.reference_id || '';
  const coverage = usePayrollComponentCoverage({
    erpCompanyId: company,
    hrmCompanyId,
    config: configRes,
  });

  const handleFieldChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!company) return;

    setSubmitting(true);
    try {
      const payload = { ...formData, company };
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '') payload[k] = null;
      });
      await payrollAccountingConfigApi.setConfig(payload);
      showToast('Payroll accounting configuration saved successfully.', 'success');
      setIsEditing(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['payroll-accounting-config', company] }),
        queryClient.invalidateQueries({ queryKey: ['payroll-accounting-status', company] }),
      ]);
      coverage.refresh();
    } catch (error) {
      showToast(error?.message || 'Failed to save configuration.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForm = useCallback(() => {
    if (configRes && configRes.id) {
      setFormData(buildInitialFormData(configRes));
      setIsEditing(false);
    } else {
      setFormData(buildInitialFormData());
    }
  }, [configRes]);

  const tabs = useMemo(
    () => [
      {
        eventKey: 'defaults',
        label: 'Account & Journal Defaults',
        icon: 'solar:settings-broken',
      },
      {
        eventKey: 'components',
        label: 'Component Map',
        icon: 'solar:layers-minimalistic-broken',
        badge: coverage.unmappedCount > 0 ? coverage.unmappedCount : undefined,
        badgeVariant: 'warning',
      },
    ],
    [coverage.unmappedCount]
  );

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName={PAYROLL_ACCOUNTING_CONFIG.subName}
        title={PAYROLL_ACCOUNTING_CONFIG.title}
        message="Loading payroll accounting configuration..."
      />
    );
  }

  const loadingData = utilsLoading || configLoading || statusLoading;

  return (
    <ModuleGuard config={PAYROLL_ACCOUNTING_CONFIG} can={can}>
      <PageTitle
        subName={PAYROLL_ACCOUNTING_CONFIG.subName}
        title={PAYROLL_ACCOUNTING_CONFIG.title}
        actions={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <BackButton
              onClick={() =>
                router.push(
                  `/accounting/accounting-configuration${company ? `?company=${company}` : ''}`
                )
              }
              text="Back to Accounting Setup"
            />
            {can.auditViewModel && company && (
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:history-broken"
                onClick={() =>
                  activeTab === 'components'
                    ? mapHistoryModal.show()
                    : configHistoryModal.show()
                }
              >
                Model History
              </AppButton>
            )}
          </div>
        }
      />

      <Card className="border shadow-sm mb-3" {...guideAnchor('payroll-accounting.filters')}>
        <Card.Body className="py-3">
          <Row className="g-3 align-items-end">
            <Col xs={12} md={4} {...guideAnchor('payroll-accounting.filters.company')}>
              <GlobalDropdown
                dropdownKey="company"
                staticOptions={companies}
                value={company}
                isHrm={false}
                utilsUrl={`${PAYROLL_ACCOUNTING_CONFIG.apiBasePath}/utils/`}
                onChange={(e) => handleCompanyChange(readDropdownVal(e))}
              />
            </Col>
            <Col xs={12} md={8}>
              <div className="text-muted fs-13">
                Configure default journals, expense accounts, liability accounts, and per-component overrides used when posting payroll runs to the ledger.
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {!company ? (
        <Card className="border shadow-sm">
          <Card.Body className="text-center py-5 text-muted">
            Select a company above to view or configure payroll accounting defaults.
          </Card.Body>
        </Card>
      ) : loadingData && !utilsRes ? (
        <div className="text-center py-5">
          <Spinner animation="border" />
        </div>
      ) : (
        <>
          {utilsRes?.accountsPlaceholder && (
            <Alert variant="warning" className="d-flex align-items-center justify-content-between gap-2 mb-3">
              <span>
                Chart of Accounts is not initialized for this company yet. Create accounts before selecting default GL mappings.
              </span>
              <Link
                href={`/accounting/chart-of-accounts?company=${company}`}
                className="btn btn-sm btn-outline-warning text-nowrap"
              >
                Open Chart of Accounts
              </Link>
            </Alert>
          )}

          <div className="mb-3" {...guideAnchor('payroll-accounting.readiness')}>
            <PayrollReadinessBanner statusInfo={statusRes} coverage={coverage} />
          </div>

          <Card className="border shadow-sm">
            <CardTabs
              tabs={tabs}
              activeKey={activeTab}
              onSelect={handleTabChange}
            />
            <Card.Body>
              {activeTab === 'defaults' ? (
                <div {...guideAnchor('payroll-accounting.defaults')}>
                  <PayrollConfigForm
                    formData={formData}
                    config={hasSavedConfig ? configRes : null}
                    isEditing={isEditing}
                    submitting={submitting}
                    canUpdate={canSaveConfig}
                    canAudit={Boolean(can.auditViewModel)}
                    optionSets={optionSets}
                    missing={statusRes?.missing || []}
                    onFormChange={handleFieldChange}
                    onEdit={() => setIsEditing(true)}
                    onCancel={handleResetForm}
                    onSubmit={handleSave}
                    onShowHistory={() => configHistoryModal.show()}
                  />
                </div>
              ) : (
                <div {...guideAnchor('payroll-accounting.component-map')}>
                  <ComponentAccountMapTab
                    companyId={company}
                    hrmCompanyId={hrmCompanyId}
                    accountOptions={optionSets.accounts}
                    config={configRes}
                    canUpdate={canSaveConfig}
                  />
                </div>
              )}
            </Card.Body>
          </Card>
        </>
      )}

      {can.auditViewModel && (
        <>
          <HistoryViewModal
            show={configHistoryModal.open}
            onHide={configHistoryModal.hide}
            fetchData={() => payrollAccountingConfigApi.getModelHistory()}
            modelName="Payroll Accounting Configuration"
          />
          <HistoryViewModal
            show={mapHistoryModal.open}
            onHide={mapHistoryModal.hide}
            fetchData={() => payrollComponentMapApi.getModelHistory()}
            modelName="Payroll Component Account Mapping"
          />
        </>
      )}
    </ModuleGuard>
  );
};

export default PayrollAccountingConfigPage;
