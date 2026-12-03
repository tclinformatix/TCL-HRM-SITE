'use client';

import React, { useMemo, useState } from 'react';
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudHeaderActions,
  IconifyIcon,
  ModuleActionModals,
  ModuleGuard,
  PageTitle,
  applyServerErrors,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
  useRecordActions,
} from '@/core';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import HistoryButton from '@/components/ui/HistoryButton';

import { PAYROLL_SETTINGS_CONFIG } from './config/module.config';
import { payrollSettingsApi } from './utils/payrollSettingsApi';
import SettingsCard from './components/SettingsCard';
import DisbursementSettingsCard from './components/DisbursementSettingsCard';
import CreatePayrollSettingsModal from './modals/CreatePayrollSettingsModal';
import EditPayrollSettingsModal from './modals/EditPayrollSettingsModal';

const formatBoolean = (val) =>
  val ? (
    <Badge bg="success-subtle" className="text-success fs-12 px-2 py-1">
      Enabled
    </Badge>
  ) : (
    <Badge bg="secondary-subtle" className="text-secondary fs-12 px-2 py-1">
      Disabled
    </Badge>
  );

const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * General tab of Payroll Settings (one configuration row per company + disbursement defaults).
 */
export function GeneralPayrollSettingsTab({ isTab = false }) {
  const queryClient = useQueryClient();
  const { loading: permissionsLoading, can } = useFeaturePermissions(PAYROLL_SETTINGS_CONFIG, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ]);

  const { data: utilsData, isLoading: utilsLoading } = useQuery({
    queryKey: ['payroll-settings-utils'],
    queryFn: () => payrollSettingsApi.getUtils({ static: 'true' }),
    enabled: Boolean(can.view),
    staleTime: 5 * 60 * 1000,
  });

  const {
    companies,
    companyId: company,
    loading: solverLoading,
    handleCompanyChange,
  } = useCompanySolver({
    companies: utilsData?.companies,
    syncUrl: true,
    enabled: Boolean(can.view && utilsData),
  });

  const companyLoading = utilsLoading || solverLoading;

  const choices = useMemo(
    () => ({
      frequency_choices: utilsData?.frequency_choices || {},
      currency_choices: utilsData?.currency_choices || {},
      exemption_choices: utilsData?.exemption_choices || {},
    }),
    [utilsData]
  );

  const {
    data: settings = null,
    isLoading: fetchingSettings,
    error: settingsError,
    refetch: refetchSettings,
  } = useQuery({
    queryKey: ['payroll-settings-company', company],
    queryFn: () => payrollSettingsApi.getCompanySettings(company),
    enabled: Boolean(can.view && company),
    retry: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const createModal = useModal();
  const editModal = useModal();

  const invalidateSettings = () => {
    queryClient.invalidateQueries({ queryKey: ['payroll-settings-company', company] });
    refetchSettings();
  };

  const recordActions = useRecordActions({
    modelName: PAYROLL_SETTINGS_CONFIG.modelName,
    selectedCompany: company,
    deleteApiFn: payrollSettingsApi.delete,
    historyApiFn: payrollSettingsApi.getHistory,
    modelHistoryApiFn: payrollSettingsApi.getModelHistory,
    recordLabel: PAYROLL_SETTINGS_CONFIG.recordLabel,
    onDeleteSuccess: invalidateSettings,
  });

  const handleCreateSettings = async (payload, form) => {
    setSubmitting(true);
    try {
      await payrollSettingsApi.create(payload);
      showToast('Payroll settings initialized successfully.', 'success');
      createModal.hide();
      invalidateSettings();
    } catch (err) {
      if (!applyServerErrors(err, form?.setError)) {
        showToast(err?.message || 'Failed to initialize payroll settings.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSettings = async (payload, form) => {
    if (!settings?.id) return;
    setSubmitting(true);
    try {
      await payrollSettingsApi.update(settings.id, payload);
      showToast('Payroll settings updated successfully.', 'success');
      editModal.hide();
      invalidateSettings();
    } catch (err) {
      if (!applyServerErrors(err, form?.setError)) {
        showToast(err?.message || 'Failed to update payroll settings.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModuleGuard
      config={PAYROLL_SETTINGS_CONFIG}
      can={can}
      loading={permissionsLoading || companyLoading || (Boolean(company) && fetchingSettings)}
      apiError={settingsError?.message || null}
    >
      {!isTab && <PageTitle title="Payroll Settings" />}

      {companies.length > 1 && (
        <FilterContainer>
          <Row className="align-items-end g-2">
            <Col xs={12} md={4} lg={3}>
              <CompanyFilter
                options={companies}
                value={company}
                onChange={(e) => handleCompanyChange(e.target.value)}
                valueKey="id"
                labelKey={(c) => c.name || c.company_name}
              />
            </Col>
          </Row>
        </FilterContainer>
      )}

      <div className="d-flex justify-content-end mb-3">
        {settings ? (
          <CrudHeaderActions
            config={PAYROLL_SETTINGS_CONFIG}
            canCreate={Boolean(can.update)}
            onCreateClick={editModal.show}
            createLabel="Edit Settings"
            canAuditViewModel={Boolean(can.auditViewModel)}
            onOpenHistory={recordActions.modelHistoryModal.show}
            extraActions={
              <>
                {can.auditView && (
                  <HistoryButton onClick={() => recordActions.recordHistoryModal.show(settings)} />
                )}
                {can.delete && (
                  <AppButton
                    variant="danger"
                    size="sm"
                    icon="solar:restart-broken"
                    onClick={() => recordActions.deleteConfirmModal.show(settings)}
                  >
                    Reset Settings
                  </AppButton>
                )}
              </>
            }
          />
        ) : (
          !fetchingSettings && (
            <Badge
              bg="warning-subtle"
              className="text-warning fs-12 px-3 py-2 fw-semibold rounded-pill d-inline-flex align-items-center gap-1 border border-warning-subtle"
            >
              <IconifyIcon icon="solar:info-circle-bold-duotone" className="fs-16" />
              Pending Configuration
            </Badge>
          )
        )}
      </div>

      {!fetchingSettings && !settings && (
        <div className="d-flex justify-content-center my-4">
          <Card className="border shadow-sm text-center py-4 px-3" style={{ maxWidth: '580px' }}>
            <CardBody>
              <div
                className="d-flex align-items-center justify-content-center mx-auto mb-3 rounded-4 bg-primary-subtle text-primary"
                style={{ width: '72px', height: '72px' }}
              >
                <IconifyIcon icon="solar:settings-bold-duotone" style={{ fontSize: '38px' }} />
              </div>
              <h4 className="fw-bold mb-2 text-body">Initialize Payroll Settings</h4>
              <p className="text-muted fs-14 mb-4">
                Payroll rules, payment dates, tax options, and overtime calculations have not been
                configured for this company yet. Set them up now to enable salary processing.
              </p>
              {can.create && (
                <AppButton
                  variant="primary"
                  icon="ri:add-circle-line"
                  onClick={createModal.show}
                >
                  Configure Payroll Settings
                </AppButton>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {settings && (
        <Row className="g-4">
          <Col lg={3} md={6}>
            <SettingsCard
              title="General & Pay Period"
              icon="ri:calendar-line"
              variant="primary"
              items={[
                {
                  icon: 'ri:calendar-line',
                  label: 'Frequency',
                  value:
                    choices.frequency_choices[settings.payroll_frequency] ||
                    settings.payroll_frequency,
                },
                {
                  icon: 'ri:money-dollar-circle-line',
                  label: 'Currency',
                  value: settings.currency,
                },
                {
                  icon: 'ri:split-cells-horizontal',
                  label: 'Range',
                  value: `Day ${settings.pay_period_start_day} - ${settings.pay_period_end_day}`,
                },
                {
                  icon: 'ri:calendar-todo-line',
                  label: 'Pay Date',
                  value: `Day ${settings.default_payment_date}`,
                },
                {
                  icon: 'ri:time-line',
                  label: 'Month Basis',
                  value: settings.use_fixed_30_days ? 'Fixed 30 Days' : 'Actual Days',
                },
              ]}
            />
          </Col>

          <Col lg={3} md={6}>
            <SettingsCard
              title="Overtime Settings"
              icon="ri:time-line"
              variant="success"
              items={[
                {
                  icon: 'ri:checkbox-circle-line',
                  label: 'Overtime',
                  value: formatBoolean(settings.overtime_calculation_enabled),
                },
                {
                  icon: 'ri:alarm-warning-line',
                  label: 'Daily Hours',
                  value: `${settings.standard_working_hours_per_day} hrs`,
                  show: settings.overtime_calculation_enabled,
                },
                {
                  icon: 'ri:calculator-line',
                  label: 'Multiplier',
                  value: `${settings.overtime_multiplier}x rate`,
                  show: settings.overtime_calculation_enabled,
                },
              ]}
            />
          </Col>

          <Col lg={3} md={6}>
            <SettingsCard
              title="Tax & Statutory"
              icon="ri:percent-line"
              variant="warning"
              items={[
                {
                  icon: 'ri:checkbox-circle-line',
                  label: 'Tax Calc',
                  value: formatBoolean(settings.tax_calculation_enabled),
                },
                {
                  icon: 'ri:checkbox-circle-line',
                  label: 'Auto Tax Calc',
                  value: formatBoolean(settings.auto_calculate_tax),
                  show: settings.tax_calculation_enabled,
                },
                {
                  icon: 'ri:checkbox-circle-line',
                  label: 'Round Tax',
                  value: formatBoolean(settings.round_tax),
                  show: settings.tax_calculation_enabled && settings.auto_calculate_tax,
                },
                {
                  icon: 'ri:file-list-3-line',
                  label: 'Deductions',
                  value: formatBoolean(settings.auto_calculate_statutory_deductions),
                  show: settings.tax_calculation_enabled,
                },
                {
                  icon: 'ri:play-circle-line',
                  label: 'Fiscal Start',
                  value: settings.fiscal_start,
                  show: settings.tax_calculation_enabled && settings.auto_calculate_tax,
                },
                {
                  icon: 'ri:stop-circle-line',
                  label: 'Fiscal End',
                  value: settings.fiscal_end,
                  show: settings.tax_calculation_enabled && settings.auto_calculate_tax,
                },
                {
                  icon: 'ri:shield-line',
                  label: 'Exemption',
                  value:
                    choices.exemption_choices[settings.exemption_type] || settings.exemption_type,
                  show: settings.tax_calculation_enabled && settings.auto_calculate_tax,
                },
                {
                  icon: 'ri:money-dollar-box-line',
                  label: 'Amount',
                  value: `${formatCurrency(settings.exemption_amount)} ${settings.currency}`,
                  show: settings.tax_calculation_enabled && settings.auto_calculate_tax,
                },
                {
                  icon: 'ri:percent-line',
                  label: 'Tax Rate',
                  value: `${settings.company_tax_percentage}%`,
                  show: settings.tax_calculation_enabled && settings.auto_calculate_tax,
                },
                {
                  icon: 'ri:discount-percent-line',
                  label: 'Rebate',
                  value: `${settings.rebate_percentage}%`,
                  show: settings.tax_calculation_enabled && settings.auto_calculate_tax,
                },
              ]}
            />
          </Col>

          <Col lg={3} md={6}>
            <SettingsCard
              title="Rules & Penalty"
              icon="ri:alert-line"
              variant="danger"
              items={[
                {
                  icon: 'ri:subtract-line',
                  label: 'Negative Pay',
                  value: formatBoolean(settings.allow_negative_pay),
                },
                {
                  icon: 'ri:copper-coin-line',
                  label: 'Round Cent',
                  value: formatBoolean(settings.round_to_nearest_cent),
                },
                {
                  icon: 'ri:alert-line',
                  label: 'Penalty',
                  value: formatBoolean(settings.allow_late_penalty),
                },
                {
                  icon: 'ri:money-dollar-circle-line',
                  label: 'Amount',
                  value: `${formatCurrency(settings.late_days_amount)} ${settings.currency}`,
                  show: settings.allow_late_penalty,
                },
                {
                  icon: 'ri:calendar-line',
                  label: 'Threshold',
                  value: `${settings.late_days_threshold} days`,
                  show: settings.allow_late_penalty,
                },
                {
                  icon: 'ri:percent-line',
                  label: 'Rate',
                  value: `${settings.late_penalty_percentage}%`,
                  show: settings.allow_late_penalty,
                },
              ]}
            />
          </Col>
        </Row>
      )}

      <DisbursementSettingsCard
        companyId={company}
        canUpdate={Boolean(can?.update || can?.create)}
      />

      <CreatePayrollSettingsModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateSettings}
        companies={companies}
        preselectedCompany={company}
        choices={choices}
        submitting={submitting}
      />

      <EditPayrollSettingsModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleUpdateSettings}
        record={settings}
        companies={companies}
        preselectedCompany={company}
        choices={choices}
        submitting={submitting}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}

export default GeneralPayrollSettingsTab;
