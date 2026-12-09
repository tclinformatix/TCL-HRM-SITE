'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Card, CardBody, Spinner } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  GlobalDropdown,
  ModuleGuard,
  CrudTabs,
  IconifyIcon,
  PageTitle,
  useFeaturePermissions,
  useCompanySolver,
  subAnchor,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import useOpt from '@/hooks/useOpt';
import applicationTemplateApi from '@/utils/applicationTemplateApi';
import GeneralSettingsCard from './GeneralSettingsCard';
import TemplateListTab from './TemplateListTab';
import TemplateEditor from './TemplateEditor';

/**
 * ModuleSettingsPage — the whole settings page for one borrowing module.
 *
 * Loan, Salary Advance, and Early Payout settings differ only in a module
 * string: the same document rules, the same template model, the same editor.
 * Powered by @/core primitives (ModuleGuard, useFeaturePermissions,
 * useCompanySolver, CrudTabs) and TanStack Query.
 */
const ModuleSettingsPage = ({ moduleConfig, config, guideId: propGuideId }) => {
  const { featureName, module, title, subName } = moduleConfig;
  const queryClient = useQueryClient();
  const guideId = propGuideId || config?.guideId;

  const guardConfig = useMemo(
    () =>
      config || {
        featureName,
        title,
        subName,
        actions: ['view', 'create', 'update', 'delete'],
      },
    [config, featureName, title, subName]
  );

  const queryKeyPrefix = guardConfig.queryKey || featureName;

  // 1. Declarative RBAC Permissions via Unified Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(guardConfig);

  const [editing, setEditing] = useState(undefined); // undefined = list, null = new, object = edit
  const editorSessionRef = useRef(0);

  const openEditor = useCallback((target) => {
    editorSessionRef.current += 1;
    setEditing(target);
  }, []);

  const closeEditor = useCallback(() => {
    editorSessionRef.current += 1;
    setEditing(undefined);
  }, []);

  // 2. Single Static Companies Query (cached via TanStack Query)
  const {
    data: rawCompanies,
    isLoading: companiesLoading,
    error: companiesError,
    refetch: refetchCompanies,
  } = useQuery({
    queryKey: [queryKeyPrefix, 'companies', module],
    queryFn: () => applicationTemplateApi.getCompanies(module),
    enabled: Boolean(can?.view),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const companiesList = useMemo(
    () => (Array.isArray(rawCompanies) ? rawCompanies : []),
    [rawCompanies]
  );

  // 3. Unified Company Context (URL-synced, auto-selects first company)
  const { companies, companyId, handleCompanyChange } = useCompanySolver({
    companies: companiesList,
    syncUrl: true,
    autoSelectFirst: true,
    enabled: !companiesLoading && !companiesError,
    onCompanySelected: closeEditor,
  });

  const companyOptions = useOpt(companies, 'id', 'name');

  // 4. Per-Company Settings Query
  const {
    data: settings,
    isLoading: settingsLoading,
    error: settingsError,
    refetch: refetchSettings,
  } = useQuery({
    queryKey: [queryKeyPrefix, 'settings', module, companyId],
    queryFn: () => applicationTemplateApi.getSettings(module, companyId),
    enabled: Boolean(companyId && can?.view),
    refetchOnWindowFocus: false,
  });

  // 5. Per-Company Templates Query
  const {
    data: rawTemplates,
    isLoading: loadingTemplates,
    error: templatesError,
    refetch: refetchTemplates,
  } = useQuery({
    queryKey: [queryKeyPrefix, 'templates', module, companyId],
    queryFn: () => applicationTemplateApi.list(module, companyId),
    enabled: Boolean(companyId && can?.view),
    refetchOnWindowFocus: false,
  });

  const templates = useMemo(
    () => (Array.isArray(rawTemplates) ? rawTemplates : []),
    [rawTemplates]
  );

  // 6. Module Placeholder Catalogue Query (static per module)
  const {
    data: catalogue,
    isLoading: catalogueLoading,
    error: catalogueError,
    refetch: refetchCatalogue,
  } = useQuery({
    queryKey: ['application-templates', 'placeholders', module],
    queryFn: () => applicationTemplateApi.placeholders(module),
    enabled: Boolean(can?.view),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const apiError =
    settingsError?.status === 404 || settingsError?.status === 500
      ? settingsError
      : templatesError?.status === 404 || templatesError?.status === 500
        ? templatesError
        : null;

  const handleSettingsSaved = useCallback(
    (saved) => {
      queryClient.setQueryData([queryKeyPrefix, 'settings', module, companyId], saved);
      queryClient.invalidateQueries({
        queryKey: [queryKeyPrefix, 'settings', module, companyId],
      });
    },
    [queryClient, queryKeyPrefix, module, companyId]
  );

  const refresh = useCallback(
    async (targetCompanyId = companyId) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [queryKeyPrefix, 'settings', module, targetCompanyId],
        }),
        queryClient.invalidateQueries({
          queryKey: [queryKeyPrefix, 'templates', module, targetCompanyId],
        }),
      ]);
    },
    [queryClient, queryKeyPrefix, module, companyId]
  );

  const tabs = useMemo(
    () => [
      {
        key: 'general',
        label: 'General',
        icon: 'solar:settings-broken',
      },
      {
        key: 'templates',
        label: 'Application Templates',
        icon: 'solar:documents-broken',
        badge: templates.length > 0 ? templates.length : null,
      },
    ],
    [templates.length]
  );

  const inEditor = editing !== undefined;

  return (
    <ModuleGuard
      config={guardConfig}
      can={can}
      loading={permissionsLoading || (can?.view && companiesLoading)}
      apiError={apiError}
    >
      <PageTitle title={title} guideKey={guideId} />

      {companiesError ? (
        <Card>
          <CardBody className="py-4">
            <Alert variant="danger" className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
                <span>{companiesError?.message || 'Failed to load companies.'}</span>
              </div>
              <AppButton
                variant="outline-danger"
                size="sm"
                icon="solar:restart-broken"
                onClick={() => refetchCompanies()}
              >
                Retry
              </AppButton>
            </Alert>
          </CardBody>
        </Card>
      ) : (
        <>
          {companies.length > 1 && (
            <div {...subAnchor(guideId, 'company')}>
              <FilterContainer>
                <div className="w-100" style={{ maxWidth: '340px' }}>
                  <GlobalDropdown
                    type="company"
                    options={companyOptions}
                    value={companyId}
                    onChange={handleCompanyChange}
                    label="Company"
                    placeholder="Select Company"
                    required
                    isClearable={false}
                  />
                </div>
              </FilterContainer>
            </div>
          )}

          {!companyId ? (
            <Card>
              <CardBody className="text-center py-5 text-muted">
                Select a company to configure its {moduleConfig.noun.toLowerCase()} settings.
              </CardBody>
            </Card>
          ) : inEditor ? (
            <TemplateEditor
              template={editing}
              moduleConfig={moduleConfig}
              companyId={companyId}
              catalogue={catalogue}
              canUpdate={editing ? can.update : can.create}
              onCancel={closeEditor}
              onSaved={async () => {
                const savedSession = editorSessionRef.current;
                const savedCompanyId = companyId;
                await refresh(savedCompanyId);
                if (editorSessionRef.current === savedSession) {
                  closeEditor();
                }
              }}
            />
          ) : (
            <CrudTabs
              tabs={tabs}
              tabKey="tab"
              defaultTab="general"
              can={can}
              cardClassName="border-0 shadow-sm mb-2"
            >
              {({ activeTab }) => (
                <>
                  {activeTab === 'general' ? (
                    settingsLoading || (!settings && !settingsError) ? (
                      <Card>
                        <CardBody className="text-center py-5 text-muted">
                          <Spinner animation="border" size="sm" className="me-2" />
                          Loading settings…
                        </CardBody>
                      </Card>
                    ) : settingsError && !settings ? (
                      <Alert
                        variant="danger"
                        className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
                      >
                        <div className="d-flex align-items-center gap-2">
                          <IconifyIcon
                            icon="solar:danger-triangle-broken"
                            className="fs-18 flex-shrink-0"
                          />
                          <span>{settingsError?.message || 'Failed to load settings.'}</span>
                        </div>
                        <AppButton
                          variant="outline-danger"
                          size="sm"
                          icon="solar:restart-broken"
                          onClick={() => refetchSettings()}
                        >
                          Retry
                        </AppButton>
                      </Alert>
                    ) : (
                      <div {...subAnchor(guideId, 'general')}>
                        <GeneralSettingsCard
                          moduleConfig={moduleConfig}
                          companyId={companyId}
                          settings={settings}
                          canUpdate={Boolean(can.update || can.create)}
                          onSaved={handleSettingsSaved}
                        />
                      </div>
                    )
                  ) : catalogueLoading ? (
                    <div className="text-center py-5 text-muted">
                      <Spinner animation="border" size="sm" className="me-2" />
                      Loading the editor…
                    </div>
                  ) : catalogueError || !catalogue ? (
                    <Alert
                      variant="danger"
                      className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
                    >
                      <div className="d-flex align-items-center gap-2">
                        <IconifyIcon
                          icon="solar:danger-triangle-broken"
                          className="fs-18 flex-shrink-0"
                        />
                        <span>
                          {catalogueError?.message || 'Failed to load the template catalogue.'}
                        </span>
                      </div>
                      <AppButton
                        variant="outline-danger"
                        size="sm"
                        icon="solar:restart-broken"
                        onClick={() => refetchCatalogue()}
                      >
                        Retry
                      </AppButton>
                    </Alert>
                  ) : templatesError ? (
                    <Alert
                      variant="danger"
                      className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
                    >
                      <div className="d-flex align-items-center gap-2">
                        <IconifyIcon
                          icon="solar:danger-triangle-broken"
                          className="fs-18 flex-shrink-0"
                        />
                        <span>
                          {templatesError?.message || 'Failed to load application templates.'}
                        </span>
                      </div>
                      <AppButton
                        variant="outline-danger"
                        size="sm"
                        icon="solar:restart-broken"
                        onClick={() => refetchTemplates()}
                      >
                        Retry
                      </AppButton>
                    </Alert>
                  ) : (
                    <div {...subAnchor(guideId, 'templates')}>
                      <TemplateListTab
                        templates={templates}
                        loading={loadingTemplates}
                        moduleConfig={moduleConfig}
                        can={can}
                        enforceDefault={Boolean(settings?.enforce_default_template)}
                        onEdit={openEditor}
                        onCreate={() => openEditor(null)}
                        onRefresh={() => refresh(companyId)}
                      />
                      {templates.length > 0 && (
                        <div className="text-muted fs-12 mt-3 d-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
                          The Download Application button on a {moduleConfig.noun.toLowerCase()}{' '}
                          uses the default template
                          {settings?.enforce_default_template
                            ? ''
                            : ', unless the user picks another'}
                          .
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </CrudTabs>
          )}
        </>
      )}
    </ModuleGuard>
  );
};

export default ModuleSettingsPage;
