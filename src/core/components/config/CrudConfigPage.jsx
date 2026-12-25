'use client';

import React, { useId, useMemo } from 'react';
import Link from 'next/link';
import { Alert, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import AppButton from '@/components/ui/AppButton';
import AppBadge from '@/components/ui/AppBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { guideAnchor, subAnchor } from '@/guidance/anchor';
import { readEventValue } from '../../utils/handleFormError';
import CrudForm from '../form/CrudForm';
import FormSection from '../form/FormSection';
import CrudTabs from '../tabs/CrudTabs';
import { useCrudConfig } from './useCrudConfig';
import {
  buildConfigLookupOptions,
  resolveConfigReadValue,
} from './configHelpers';

const resolveColProps = (col) => {
  if (typeof col === 'number') return { md: col };
  if (col && typeof col === 'object') return col;
  return { md: 4 };
};

const isItemVisible = (item, values, evalCtx) => {
  if (!item) return false;
  if (typeof item.when === 'function' && !item.when(values, evalCtx)) return false;
  if (item.hidden === true) return false;
  if (typeof item.hidden === 'function' && item.hidden(values, evalCtx)) return false;
  return true;
};

/**
 * Read-only view renderer for declarative Arch F `formConfig` (sections & flat fields).
 */
function ConfigReadView({ formConfig, record, lookups, companyId, form, guideId }) {
  const evalCtx = { isEdit: false, record, form, companyId, lookups };
  const values = record || {};
  const hasSections = Array.isArray(formConfig?.sections) && formConfig.sections.length > 0;
  const hasFlatFields = Array.isArray(formConfig?.fields) && formConfig.fields.length > 0;

  const renderReadField = (field) => {
    if (!isItemVisible(field, values, evalCtx)) return null;
    const options = buildConfigLookupOptions(lookups, field, evalCtx);
    const displayValue = resolveConfigReadValue(field, record, { lookups, options });
    const colProps = resolveColProps(field.col);
    const fieldAnchor = guideId && field.name ? subAnchor(guideId, `field.${field.name}`) : {};
    const helper =
      typeof field.helperText === 'function'
        ? field.helperText(values, evalCtx)
        : field.helperText || field.help;

    return (
      <Col key={field.name} {...colProps} className={field.colClassName} {...fieldAnchor}>
        <div className="mb-1">
          <span className="text-muted fs-12 d-block">
            {field.label}
            {field.required && <span className="text-danger ms-1">*</span>}
          </span>
          <div className="fw-semibold text-dark fs-13 py-1 text-break">
            {React.isValidElement(displayValue) ? displayValue : displayValue}
          </div>
          {helper && <small className="text-muted d-block fs-11">{helper}</small>}
        </div>
      </Col>
    );
  };

  return (
    <div className="d-flex flex-column gap-3">
      {hasSections &&
        formConfig.sections.map((section, idx) => {
          if (!isItemVisible(section, values, evalCtx)) return null;
          return (
            <FormSection
              key={section.key || section.title || idx}
              title={section.title}
              subtitle={section.subtitle || section.description}
              icon={section.icon}
              badge={section.badge}
              badgeVariant={section.badgeVariant}
              collapsible={section.collapsible}
              defaultOpen={section.defaultOpen}
              bordered={section.bordered !== false}
              guideId={
                section.guideId ||
                (guideId && section.key ? `${guideId}.${section.key}` : undefined)
              }
            >
              {(section.fields || []).map(renderReadField)}
            </FormSection>
          );
        })}

      {hasFlatFields && (
        <Row className="g-3">
          {formConfig.fields.map(renderReadField)}
        </Row>
      )}
    </div>
  );
}

/**
 * Universal Company-Singleton Configuration Engine (Architecture F): CrudConfigPage
 *
 * Supersedes legacy `CompanyConfigPage.jsx` with a single declarative engine built on:
 * - React Hook Form + `@/core` `zodResolver`
 * - TanStack Query (`useQuery` / `useMutation`)
 * - `useCompanySolver` (URL-synced company scope, or controlled `companyId` when `embedded`)
 * - Clean View / Edit lifecycle with 404 (and optional 400) uninitialized setup state
 * - Automatic `-1` unconfigured sentinel detection & warning banner
 * - Model & Record audit history modals + optional Delete confirmation
 * - Optional `extraTabs` via `CrudTabs` (e.g. Payroll Component Map tab)
 */
export default function CrudConfigPage({
  config,
  api,
  formConfig,
  title: propTitle,
  subName: propSubName,
  setupTitle,
  setupIcon = 'solar:settings-broken',
  guideId: propGuideId,
  embedded = false,
  companyId: controlledCompanyId,
  companies: propCompanies,
  companyUtilsApi,
  can: propCan,
  companyParamKey,
  companyPayloadKey = 'company',
  allowCompanySwitchWhileEditing = false,
  treat400AsEmpty = false,
  autoEnterEditOnEmpty = true,
  fetchLookups = true,
  sentinelKeys = ['accounts'],
  blockSaveOnSentinel = false,
  sentinelBlockMessage,
  sentinelAlert,
  allowDelete = false,
  deleteConfirmMessage,
  saveLabel = 'Save Configuration',
  editLabel = 'Edit Configuration',
  initLabel = 'Initialize Configuration',
  cancelLabel = 'Cancel',
  emptyTitle,
  emptyMessage,
  selectCompanyMessage = 'Select a company to view or configure settings.',
  companyBarExtra = null,
  titleActions = null,
  headerActions = null,
  beforeCard = null,
  afterCard = null,
  beforeFields = null,
  afterFields = null,
  extraTabs = null,
  defaultTabKey = 'defaults',
  defaultTabLabel = 'Configuration',
  defaultTabIcon = 'solar:settings-broken',
  tabKey = 'tab',
  saveSuccessMessage,
  saveErrorMessage,
  deleteSuccessMessage,
  deleteErrorMessage,
  onSaveSuccess,
  onDeleteSuccess,
  queryOptions,
  children,
}) {
  const formId = useId();
  const resolvedTitle = propTitle || config?.title || 'Configuration';
  const resolvedSubName = propSubName || config?.subName;
  const resolvedGuideId = propGuideId || config?.guideId || config?.featureName;
  const resolvedSetupTitle = setupTitle || `${resolvedTitle} Setup`;

  const state = useCrudConfig({
    config,
    api,
    formConfig,
    companyId: controlledCompanyId,
    companies: propCompanies,
    companyUtilsApi,
    can: propCan,
    embedded,
    companyParamKey,
    companyPayloadKey,
    treat400AsEmpty,
    autoEnterEditOnEmpty,
    fetchLookups,
    sentinelKeys,
    blockSaveOnSentinel,
    sentinelBlockMessage,
    saveSuccessMessage,
    saveErrorMessage,
    deleteSuccessMessage,
    deleteErrorMessage,
    onSaveSuccess,
    onDeleteSuccess,
    queryOptions,
  });

  const {
    can,
    canSave,
    canDelete,
    canAuditModel,
    canAuditRecord,
    permissionsLoading,
    companies,
    companyId,
    selectedCompany,
    companyLoading,
    handleCompanyChange,
    record,
    hasSavedConfig,
    lookups,
    hasSentinel,
    statusData,
    loading,
    configError,
    resolvedFormConfig,
    form,
    isEditing,
    startEdit,
    cancelEdit,
    submitting,
    handleSave,
    deleting,
    deleteModal,
    handleConfirmDelete,
    modelHistoryModal,
    recordHistoryModal,
    modelHistoryFetcher,
    recordHistoryFetcher,
    reload,
  } = state;

  const slotContext = useMemo(
    () => ({
      config,
      api,
      can,
      canSave,
      canDelete,
      companies,
      companyId,
      selectedCompany,
      record,
      hasSavedConfig,
      lookups,
      hasSentinel,
      statusData,
      isEditing,
      submitting,
      form,
      startEdit,
      cancelEdit,
      reload,
      openModelHistory: modelHistoryModal.show,
      openRecordHistory: recordHistoryModal.show,
    }),
    [
      config,
      api,
      can,
      canSave,
      canDelete,
      companies,
      companyId,
      selectedCompany,
      record,
      hasSavedConfig,
      lookups,
      hasSentinel,
      statusData,
      isEditing,
      submitting,
      form,
      startEdit,
      cancelEdit,
      reload,
      modelHistoryModal.show,
      recordHistoryModal.show,
    ]
  );

  const renderSlot = (slot) =>
    typeof slot === 'function' ? slot(slotContext) : slot;

  // Resolve optional `-1` sentinel warning banner config
  const resolvedSentinelAlert = useMemo(() => {
    if (!hasSentinel || sentinelAlert === false) return null;
    if (typeof sentinelAlert === 'function') return sentinelAlert(slotContext);
    const defaults = {
      variant: 'warning',
      message:
        'Company Accounting Configuration or Chart of Accounts is not initialized for this company yet. Complete accounting setup before mapping GL accounts.',
      actionLabel: 'Open Chart of Accounts',
      actionHref: `/accounting/chart-of-accounts${companyId ? `?company=${encodeURIComponent(companyId)}` : ''}`,
    };
    if (sentinelAlert && typeof sentinelAlert === 'object') {
      return { ...defaults, ...sentinelAlert };
    }
    return defaults;
  }, [hasSentinel, sentinelAlert, slotContext, companyId]);

  // Setup Card (View / Edit / Empty state)
  const renderSettingsCard = (insideTab = false) => {
    const canShowCancel = isEditing && (hasSavedConfig || !autoEnterEditOnEmpty);
    const saveDisabled = submitting || (blockSaveOnSentinel && hasSentinel);

    const cardHeaderActions = (
      <div className="d-flex align-items-center flex-wrap gap-2">
        {renderSlot(headerActions)}

        {isEditing ? (
          <>
            {canShowCancel && (
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:close-circle-broken"
                disabled={submitting}
                onClick={cancelEdit}
              >
                {cancelLabel}
              </AppButton>
            )}
            <AppButton
              key="config-save"
              type="submit"
              form={formId}
              variant="primary"
              size="sm"
              loading={submitting}
              disabled={saveDisabled}
              icon="solar:diskette-broken"
              {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.save` : undefined)}
            >
              {saveLabel}
            </AppButton>
          </>
        ) : (
          <>
            {canAuditRecord && recordHistoryFetcher && (
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:history-broken"
                onClick={recordHistoryModal.show}
              >
                History
              </AppButton>
            )}
            {canAuditModel && modelHistoryFetcher && (
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:history-broken"
                onClick={modelHistoryModal.show}
              >
                Model History
              </AppButton>
            )}
            {allowDelete && canDelete && hasSavedConfig && (api?.delete || api?.remove) && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:trash-bin-trash-broken"
                onClick={deleteModal.show}
              >
                Delete
              </AppButton>
            )}
            {canSave && (
              <AppButton
                key="config-edit"
                variant="primary"
                size="sm"
                icon={hasSavedConfig ? 'solar:pen-2-broken' : 'solar:add-circle-broken'}
                onClick={startEdit}
                {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.edit` : undefined)}
              >
                {hasSavedConfig ? editLabel : initLabel}
              </AppButton>
            )}
          </>
        )}
      </div>
    );

    const cardContent = (
      <>
        {configError ? (
          <Alert variant="danger" className="mb-0 d-flex align-items-center justify-content-between gap-2">
            <span>{configError?.message || 'Failed to load configuration.'}</span>
            <AppButton variant="outline-danger" size="sm" onClick={reload}>
              Retry
            </AppButton>
          </Alert>
        ) : !hasSavedConfig && !isEditing ? (
          <div className="text-center py-5">
            <IconifyIcon icon={setupIcon} className="fs-48 text-muted mb-3" />
            <h5 className="text-dark mb-1">
              {emptyTitle || `No ${resolvedTitle}`}
            </h5>
            <p className="text-muted fs-13 mb-3">
              {emptyMessage ||
                `This company does not have a ${resolvedTitle.toLowerCase()} yet.`}
            </p>
            {canSave && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={startEdit}
              >
                {initLabel}
              </AppButton>
            )}
          </div>
        ) : isEditing ? (
          <CrudForm
            form={form}
            formId={formId}
            formConfig={resolvedFormConfig}
            record={record}
            isEdit={hasSavedConfig}
            onSubmit={handleSave}
            submitting={submitting}
            actions={false}
            guideId={resolvedGuideId}
            beforeFields={renderSlot(beforeFields)}
            afterFields={renderSlot(afterFields)}
          >
            {renderSlot(children)}
          </CrudForm>
        ) : (
          <>
            {renderSlot(beforeFields)}
            <ConfigReadView
              formConfig={resolvedFormConfig}
              record={record}
              lookups={lookups}
              companyId={companyId}
              form={form}
              guideId={resolvedGuideId}
            />
            {renderSlot(afterFields)}
            {renderSlot(children)}
          </>
        )}
      </>
    );

    if (insideTab) {
      return (
        <div {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.${defaultTabKey}` : undefined)}>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pb-3 mb-3 border-bottom">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon={setupIcon} className="text-primary fs-18" />
              <h6 className="mb-0 fw-semibold">{resolvedSetupTitle}</h6>
              <AppBadge variant={hasSavedConfig ? 'success' : 'warning'} size="sm">
                {hasSavedConfig ? 'Configured' : 'Not Configured'}
              </AppBadge>
            </div>
            {cardHeaderActions}
          </div>
          {cardContent}
        </div>
      );
    }

    return (
      <Card
        className="border shadow-sm"
        {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.setup` : undefined)}
      >
        <CardHeader className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2 bg-light-subtle border-bottom">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon={setupIcon} className="text-primary fs-18" />
            <h6 className="mb-0 fw-semibold">{resolvedSetupTitle}</h6>
            {!loading && !configError && (
              <AppBadge variant={hasSavedConfig ? 'success' : 'warning'} size="sm">
                {hasSavedConfig ? 'Configured' : 'Not Configured'}
              </AppBadge>
            )}
          </div>
          {cardHeaderActions}
        </CardHeader>
        <CardBody
          className="p-3 p-md-4"
          {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.form` : undefined)}
        >
          {cardContent}
        </CardBody>
      </Card>
    );
  };

  // Optional multi-tab layout when `extraTabs` is supplied
  const resolvedTabs = useMemo(() => {
    const rawExtra =
      typeof extraTabs === 'function' ? extraTabs(slotContext) : extraTabs;
    if (!Array.isArray(rawExtra) || rawExtra.length === 0) return null;
    return [
      {
        key: defaultTabKey,
        label: defaultTabLabel,
        icon: defaultTabIcon,
      },
      ...rawExtra,
    ];
  }, [extraTabs, slotContext, defaultTabKey, defaultTabLabel, defaultTabIcon]);

  const workspaceBody = (
    <>
      {!embedded && (
        <PageTitle
          title={resolvedTitle}
          subName={resolvedSubName}
          actions={renderSlot(titleActions)}
        />
      )}

      {!embedded && (
        <Card
          className="border-0 shadow-sm mb-3"
          {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.filters` : undefined)}
        >
          <CardBody className="py-2 px-3">
            <Row className="g-2 align-items-end">
              <Col
                xs={12}
                sm={6}
                md={4}
                lg={3}
                {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.company` : undefined)}
              >
                <GlobalDropdown
                  type="company"
                  label="Company"
                  options={companies}
                  value={companyId}
                  disabled={!allowCompanySwitchWhileEditing && isEditing && hasSavedConfig}
                  onChange={(val) => handleCompanyChange(readEventValue(val))}
                  placeholder="Select Company"
                  isClearable={false}
                />
              </Col>
              {companyBarExtra && (
                <Col xs={12} md={8} lg={9}>
                  {renderSlot(companyBarExtra)}
                </Col>
              )}
            </Row>
          </CardBody>
        </Card>
      )}

      {!companyId ? (
        <Card className="border shadow-sm">
          <CardBody className="text-center text-muted py-5">
            {selectCompanyMessage}
          </CardBody>
        </Card>
      ) : loading ? (
        <LoadingComponent
          subName={resolvedSubName}
          title={resolvedTitle}
          message={`Loading ${resolvedTitle.toLowerCase()}...`}
        />
      ) : (
        <>
          {resolvedSentinelAlert && (
            <Alert
              variant={resolvedSentinelAlert.variant || 'warning'}
              className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3"
              data-testid="config-sentinel-alert"
            >
              <span>{resolvedSentinelAlert.message}</span>
              {resolvedSentinelAlert.actionHref && (
                <Link
                  href={resolvedSentinelAlert.actionHref}
                  className="btn btn-sm btn-outline-warning text-nowrap"
                >
                  {resolvedSentinelAlert.actionLabel || 'Open Setup'}
                </Link>
              )}
            </Alert>
          )}

          {beforeCard && <div className="mb-3">{renderSlot(beforeCard)}</div>}

          {resolvedTabs ? (
            <CrudTabs
              tabs={resolvedTabs}
              tabKey={tabKey}
              defaultTab={defaultTabKey}
              can={can}
              record={record}
              reload={reload}
              preserveParams={[companyParamKey || config?.companyParamKey || 'company']}
            >
              {({ activeTab, activeTabConfig }) => {
                if (activeTab === defaultTabKey) {
                  return renderSettingsCard(true);
                }
                if (typeof activeTabConfig?.render === 'function') {
                  return activeTabConfig.render(slotContext);
                }
                const TabComponent = activeTabConfig?.component;
                if (React.isValidElement(TabComponent)) return TabComponent;
                const isComponentType =
                  typeof TabComponent === 'function' ||
                  (typeof TabComponent === 'object' && TabComponent !== null && Boolean(TabComponent.$$typeof));
                if (isComponentType) {
                  return <TabComponent {...slotContext} />;
                }
                return null;
              }}
            </CrudTabs>
          ) : (
            renderSettingsCard(false)
          )}

          {afterCard && <div className="mt-3">{renderSlot(afterCard)}</div>}
        </>
      )}

      {/* Audit History & Optional Delete Modals */}
      {canAuditModel && modelHistoryFetcher && (
        <HistoryViewModal
          show={modelHistoryModal.open}
          onHide={modelHistoryModal.hide}
          fetchData={modelHistoryFetcher}
          modelName={resolvedTitle}
        />
      )}

      {canAuditRecord && recordHistoryFetcher && (
        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={recordHistoryModal.hide}
          fetchData={recordHistoryFetcher}
          modelName={resolvedTitle}
        />
      )}

      {allowDelete && canDelete && (api?.delete || api?.remove) && (
        <ActionConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          onConfirm={handleConfirmDelete}
          actionName="Delete"
          variant="danger"
          message={
            deleteConfirmMessage ||
            `Are you sure you want to permanently delete this ${resolvedTitle.toLowerCase()}?`
          }
          submitting={deleting}
        />
      )}
    </>
  );

  if (embedded) {
    return workspaceBody;
  }

  return (
    <ModuleGuard
      config={config}
      can={can}
      loading={permissionsLoading || companyLoading}
    >
      {workspaceBody}
    </ModuleGuard>
  );
}
