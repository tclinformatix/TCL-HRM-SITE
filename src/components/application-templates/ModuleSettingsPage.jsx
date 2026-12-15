'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Card, CardBody, Spinner } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppBadge,
  AppButton,
  CrudWorkspaceHub,
  IconifyIcon,
  subAnchor,
  useWorkspaceScope,
} from '@/core';
import applicationTemplateApi from '@/utils/applicationTemplateApi';
import GeneralSettingsCard from './GeneralSettingsCard';
import TemplateListTab from './TemplateListTab';
import TemplateEditor from './TemplateEditor';

function TemplateCountBadge({ queryKeyPrefix, module, companyId }) {
  const { data: rawTemplates } = useQuery({
    queryKey: [queryKeyPrefix, 'templates', module, companyId],
    queryFn: () => applicationTemplateApi.list(module, companyId),
    enabled: Boolean(companyId),
    refetchOnWindowFocus: false,
  });
  const count = Array.isArray(rawTemplates) ? rawTemplates.length : 0;
  if (!count) return null;
  return (
    <AppBadge variant="primary" size="sm" pill className="ms-1 font-monospace">
      {count}
    </AppBadge>
  );
}

function ModuleSettingsContent({
  moduleConfig,
  queryKeyPrefix,
  guideId,
  editing,
  openEditor,
  closeEditor,
  editorSessionRef,
}) {
  const queryClient = useQueryClient();
  const { companyId, can, activeTab } = useWorkspaceScope();
  const { module } = moduleConfig;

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

  if (!companyId) {
    return (
      <Card>
        <CardBody className="text-center py-5 text-muted">
          Select a company to configure its {moduleConfig.noun.toLowerCase()} settings.
        </CardBody>
      </Card>
    );
  }

  if (editing !== undefined) {
    return (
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
    );
  }

  if (activeTab === 'general') {
    if (settingsLoading || (!settings && !settingsError)) {
      return (
        <Card>
          <CardBody className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading settings…
          </CardBody>
        </Card>
      );
    }
    if (settingsError && !settings) {
      return (
        <Alert
          variant="danger"
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
        >
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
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
      );
    }
    return (
      <div {...subAnchor(guideId, 'general')}>
        <GeneralSettingsCard
          moduleConfig={moduleConfig}
          companyId={companyId}
          settings={settings}
          canUpdate={Boolean(can.update || can.create)}
          onSaved={handleSettingsSaved}
        />
      </div>
    );
  }

  if (catalogueLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Loading the editor…
      </div>
    );
  }

  if (catalogueError || !catalogue) {
    return (
      <Alert
        variant="danger"
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
      >
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
          <span>{catalogueError?.message || 'Failed to load the template catalogue.'}</span>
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
    );
  }

  if (templatesError) {
    return (
      <Alert
        variant="danger"
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
      >
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
          <span>{templatesError?.message || 'Failed to load application templates.'}</span>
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
    );
  }

  return (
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
          The Download Application button on a {moduleConfig.noun.toLowerCase()} uses the default
          template
          {settings?.enforce_default_template ? '' : ', unless the user picks another'}.
        </div>
      )}
    </div>
  );
}

/**
 * ModuleSettingsPage — Arch E Workspace Hub for borrowing module rules & application templates.
 */
const ModuleSettingsPage = ({ moduleConfig, config, guideId: propGuideId }) => {
  const { featureName, module, title, subName } = moduleConfig;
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
  const features = useMemo(
    () => ({
      [guardConfig.featureName]: guardConfig.actions || ['view', 'create', 'update', 'delete'],
    }),
    [guardConfig]
  );

  const [editing, setEditing] = useState(undefined);
  const editorSessionRef = useRef(0);

  const openEditor = useCallback((target) => {
    editorSessionRef.current += 1;
    setEditing(target);
  }, []);

  const closeEditor = useCallback(() => {
    editorSessionRef.current += 1;
    setEditing(undefined);
  }, []);

  const inEditor = editing !== undefined;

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
        badge: ({ companyId }) => (
          <TemplateCountBadge
            queryKeyPrefix={queryKeyPrefix}
            module={module}
            companyId={companyId}
          />
        ),
      },
    ],
    [queryKeyPrefix, module]
  );

  const companyScope = useMemo(
    () => ({
      utilsApi: async () => {
        const list = await applicationTemplateApi.getCompanies(module);
        return { companies: Array.isArray(list) ? list : [] };
      },
      urlKey: 'company',
      autoSelectFirst: true,
      syncUrl: true,
      showSelector: !inEditor,
      onCompanySelected: closeEditor,
    }),
    [module, inEditor, closeEditor]
  );

  return (
    <CrudWorkspaceHub
      config={guardConfig}
      title={title}
      subName={subName}
      guideId={guideId}
      features={features}
      tabs={inEditor ? [] : tabs}
      tabKey="tab"
      defaultTab="general"
      companyScope={companyScope}
      cardWrapper={!inEditor}
      cardClassName="border-0 shadow-sm mb-2"
      bodyClassName={inEditor ? 'p-0' : 'p-3'}
    >
      {() => (
        <ModuleSettingsContent
          moduleConfig={moduleConfig}
          queryKeyPrefix={queryKeyPrefix}
          guideId={guideId}
          editing={editing}
          openEditor={openEditor}
          closeEditor={closeEditor}
          editorSessionRef={editorSessionRef}
        />
      )}
    </CrudWorkspaceHub>
  );
};

export default ModuleSettingsPage;
