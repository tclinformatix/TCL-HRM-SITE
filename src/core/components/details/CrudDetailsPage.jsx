'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Col, Row } from 'react-bootstrap';
import { useQueryClient } from '@tanstack/react-query';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from './DetailsHeader';
import { DetailsGrid, resolvePropertyPath } from './DetailsCard';
import { useCrudDetails } from '../../hooks/useCrudDetails';
import { ModuleActionModals } from '../../hooks/useRecordActions';
import { showToast } from '../../utils/toast';
import { applyServerErrors } from '../../utils/applyServerErrors';
import { guideAnchor } from '@/guidance/anchor';
import KpiTile from '@/components/ui/KpiTile';
import CrudTabs from '../tabs/CrudTabs';

const CrudFormModal = dynamic(() => import('../form/CrudFormModal'), { ssr: false });

/**
 * Universal CrudDetailsPage Component
 *
 * Encapsulates the complete details page architecture:
 * - DetailsStateGuard with declarative RBAC permissions and loading/error states
 * - DetailsHeader with decoupled, auto-partitioned primary and dropdown actions
 * - Declarative Summary Stats / KPI Tiles strip
 * - Declarative DetailsGrid rendering config-driven sections schema
 * - Declarative Tabs Hub powered by CrudTabs
 * - Fully managed EditModal lifecycle (open state, submission spinner, toast, refetch)
 * - ModuleActionModals for Delete confirmation, Record history, and Model history
 * - Rich extensibility slots (children, beforeSections, afterSections, extraModals)
 *
 * @param {object} props
 * @param {object} props.config - Central module config descriptor (from defineModuleConfig)
 * @param {object} props.api - Module API service
 * @param {string|number} [props.recordId] - Explicit record ID
 * @param {Array|Function} [props.sections] - Sections schema array or builder function
 * @param {Array<string|object>} [props.actions] - Override declarative actions list
 * @param {Array<object>|Function} [props.stats] - Declarative KPI stats tiles
 * @param {Array<object>|Function} [props.tabs] - Declarative tabs descriptor array
 * @param {string} [props.tabKey='tab'] - Query parameter key for tabs
 * @param {string} [props.defaultTab] - Explicit fallback tab key
 * @param {string|Function} [props.title] - Override title or formatter function
 * @param {string|Function} [props.subtitle] - Override subtitle or formatter function
 * @param {string} [props.status] - Status override for StatusBadge
 * @param {string} [props.status_display] - Humanized status display override
 * @param {React.ComponentType} [props.EditModal] - Modal component for updating the record
 * @param {Function} [props.onEditSubmit] - Custom edit submit handler
 * @param {Record<string, Function>} [props.customHandlers={}] - Action handler overrides
 * @param {Function} [props.onDeleteSuccess] - Callback after record is deleted
 * @param {Function} [props.onUpdateSuccess] - Callback after record is updated
 * @param {React.ReactNode|Function} [props.beforeSections] - Slot rendered above sections
 * @param {React.ReactNode|Function} [props.afterSections] - Slot rendered below sections
 * @param {React.ReactNode|Function} [props.extraModals] - Slot for module-specific modals
 * @param {Function} [props.renderHeader] - Optional custom header renderer
 * @param {object} [props.queryOptions] - Options for TanStack Query
 * @param {React.ReactNode|Function} [props.children] - Extensibility slot for custom domain cards
 */
export default function CrudDetailsPage({
  config,
  detailConfig,
  detailsConfig,
  api,
  recordId,
  sections,
  actions: propActions,
  stats: propStats,
  tabs: propTabs,
  tabKey: propTabKey,
  defaultTab: propDefaultTab,
  title: propTitle,
  subtitle: propSubtitle,
  status: propStatus,
  status_display: propStatusDisplay,
  formConfig,
  EditModal,

  onEditSubmit,
  customHandlers = {},
  onDeleteSuccess,
  onUpdateSuccess,
  onSignatorySuccess,
  beforeSections,
  afterSections,
  extraModals,
  headerExtra,
  headerChildren,
  renderHeader,
  currentUserId,
  canByFeature,
  queryOptions,
  guideId: propGuideId,
  children,
}) {
  const dConfig = detailsConfig || detailConfig || {};
  const resolvedGuideId = propGuideId || dConfig?.guideId || config?.detailGuideId;
  const queryClient = useQueryClient();
  const moduleQueryKey = config?.queryKey || config?.featureName;

  const {
    id,
    record,
    dataLoading,
    permissionsLoading,
    error,
    can,
    reload,
    onSignatorySuccess: handleSignatorySuccess,
    editModal,
    openEdit,
    submitting,
    setSubmitting,
    recordActions,
    handlers,
    openDocumentPdf,
    title,
    subtitle,
    status: resolvedStatus,
    status_display: resolvedStatusDisplay,
  } = useCrudDetails({
    config,
    detailConfig: dConfig,
    api,
    recordId,
    title: propTitle,
    subtitle: propSubtitle,
    status: propStatus,
    status_display: propStatusDisplay,
    customHandlers,
    onDeleteSuccess,
    onUpdateSuccess,
    onSignatorySuccess,
    queryOptions,
  });

  // Standard Edit Submission Handler (safely supports (payload), (payload, form), (id, payload), and (payload, id))
  const handleEditSubmit = async (arg1, arg2) => {
    const isPrimitiveId = (val) => typeof val === 'string' || typeof val === 'number';
    let payload = arg1;
    let targetId = id;
    let formArg = null;

    if (arg2 !== undefined) {
      if (isPrimitiveId(arg1)) {
        targetId = arg1;
        payload = arg2;
      } else if (isPrimitiveId(arg2)) {
        payload = arg1;
        targetId = arg2;
      } else {
        payload = arg1;
        formArg = arg2;
      }
    }

    if (typeof onEditSubmit === 'function') {
      return onEditSubmit(payload, {
        editModal,
        reload,
        record,
        setSubmitting,
        targetId,
        form: formArg,
      });
    }

    setSubmitting(true);
    try {
      if (typeof api?.update !== 'function') {
        throw new Error(
          `[CrudDetailsPage] api.update is not implemented for module "${config?.featureName || 'unknown'}".`
        );
      }
      const res = await api.update(targetId, payload);
      showToast(res?.message || res?.detail || `${config?.modelName || 'Record'} updated successfully.`, 'success');
      editModal.hide();
      if (moduleQueryKey) {
        queryClient.invalidateQueries({ queryKey: [moduleQueryKey] });
      }
      if (typeof onUpdateSuccess === 'function') {
        await onUpdateSuccess();
      }
      await reload();
    } catch (err) {
      const mapped = formArg?.setError ? applyServerErrors(err, formArg.setError) : false;
      if (!mapped) {
        const errorMsg =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          err?.response?.data?.msg ||
          err?.detail ||
          err?.message ||
          'Failed to update record.';
        showToast(errorMsg, 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Resolve Declarative Sections Schema
  const resolvedSections = useMemo(() => {
    const sectionSource = sections || dConfig.sections || config?.detailsSections;
    let rawSections = [];
    if (typeof sectionSource === 'function') {
      if (!record) return [];
      rawSections = sectionSource(record, { can, config }) || [];
    } else if (Array.isArray(sectionSource)) {
      rawSections = sectionSource;
    }

    if (!Array.isArray(rawSections) || !record) {
      return rawSections || [];
    }

    // Automatically resolve field values and function getters from record
    return rawSections.map((section) => {
      if (!section || !Array.isArray(section.fields)) return section;
      return {
        ...section,
        fields: section.fields.map((field) => {
          if (!field) return field;
          let val = field.value;
          if (val === undefined && field.key) {
            val = resolvePropertyPath(record, field.key);
          } else if (typeof val === 'function') {
            val = val(record);
          }
          return {
            ...field,
            value: val,
          };
        }),
      };
    });
  }, [sections, dConfig.sections, config, record, can]);

  // Resolve Declarative Actions List
  const resolvedActions = useMemo(() => {
    return propActions || dConfig.actions || config?.detailsActions || ['edit', 'delete', 'history'];
  }, [propActions, dConfig.actions, config?.detailsActions]);

  // Resolve Declarative Stats / KPI Tiles
  const resolvedStats = useMemo(() => {
    const statSource = propStats || dConfig.stats || config?.detailsStats;
    if (typeof statSource === 'function') {
      if (!record) return [];
      return statSource(record, { can, config }) || [];
    }
    if (Array.isArray(statSource)) {
      return statSource;
    }
    return [];
  }, [propStats, dConfig.stats, config?.detailsStats, record, can, config]);

  // Resolve Declarative Tabs
  const resolvedTabs = useMemo(() => {
    const tabSource = propTabs || dConfig.tabs || config?.detailsTabs;
    if (typeof tabSource === 'function') {
      if (!record) return [];
      return tabSource(record, { can, config }) || [];
    }
    if (Array.isArray(tabSource)) {
      return tabSource;
    }
    return [];
  }, [propTabs, dConfig.tabs, config?.detailsTabs, record, can, config]);


  const slotContext = useMemo(
    () => ({
      id,
      record,
      can,
      reload,
      isBusy: submitting,
      editModal,
      openEdit,
      handlers,
      openDocumentPdf,
    }),
    [id, record, can, reload, submitting, editModal, openEdit, handlers, openDocumentPdf]
  );

  return (
    <DetailsStateGuard
      config={config}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={dataLoading}
      record={record}
      error={error}
    >
      {/* Declarative Details Header */}
      {typeof renderHeader === 'function' ? (
        renderHeader({
          title,
          subtitle,
          status: resolvedStatus,
          status_display: resolvedStatusDisplay,
          fallbackUrl: dConfig?.fallbackUrl || config?.detailsFallbackUrl || config?.basePath,
          actions: resolvedActions,
          record,
          can,
          canByFeature,
          currentUserId,
          handlers,
          config,
          api,
          isHrm: config?.isHrm,
          onSignatorySuccess: handleSignatorySuccess,
          reload,
          editModal,
          openEdit,
          openDocumentPdf,
          guideKey: resolvedGuideId,
          guideId: resolvedGuideId,
        })
      ) : (
        <DetailsHeader
          title={title}
          subtitle={subtitle}
          status={resolvedStatus}
          status_display={resolvedStatusDisplay}
          fallbackUrl={dConfig?.fallbackUrl || config?.detailsFallbackUrl || config?.basePath}
          actions={resolvedActions}
          record={record}
          can={can}
          canByFeature={canByFeature}
          currentUserId={currentUserId}
          handlers={handlers}
          config={config}
          api={api}
          isHrm={config?.isHrm}
          signatoryStatus={
            typeof dConfig?.signatoryStatus === 'function'
              ? dConfig.signatoryStatus(record)
              : dConfig?.signatoryStatus
          }
          onSignatorySuccess={handleSignatorySuccess}
          guideKey={resolvedGuideId}
          guideId={resolvedGuideId ? `${resolvedGuideId}.header` : undefined}
        >
          {typeof (headerExtra || headerChildren) === 'function'
            ? (headerExtra || headerChildren)(slotContext)
            : (headerExtra || headerChildren)}
        </DetailsHeader>
      )}

      {/* Declarative Summary KPI Tiles / Stats Strip */}
      {resolvedStats.length > 0 && (
        <Row className="g-2 mb-3" {...guideAnchor(dConfig?.statsGuideAnchor)}>
          {resolvedStats.map((stat, idx) => {
            const val = typeof stat.render === 'function'
              ? stat.render(record)
              : (typeof stat.value === 'function' ? stat.value(record) : stat.value);
            const sub = typeof stat.sub === 'function' ? stat.sub(record) : stat.sub;
            const variant = typeof stat.variant === 'function' ? stat.variant(record) : stat.variant || 'primary';
            const total = resolvedStats.length;
            const isLastOddMobile = total % 2 === 1 && idx === total - 1;
            const mdCol = Math.max(3, Math.floor(12 / total));
            return (
              <Col
                key={stat.label || idx}
                xs={isLastOddMobile ? 12 : 6}
                sm={isLastOddMobile ? 12 : 6}
                md={mdCol}
                lg={mdCol}
              >
                <KpiTile
                  label={stat.label}
                  value={val}
                  sub={sub}
                  icon={stat.icon}
                  variant={variant}
                  onClick={stat.onClick ? () => stat.onClick(record) : undefined}
                />
              </Col>
            );
          })}
        </Row>
      )}

      {/* Slot: Before Sections */}
      {typeof beforeSections === 'function'
        ? beforeSections(slotContext)
        : beforeSections}

      {/* Declarative Details Sections Grid */}
      {resolvedSections.length > 0 && (
        <Row className="g-3 mb-3">
          <Col xl={12}>
            <DetailsGrid sections={resolvedSections} record={record} />
          </Col>
        </Row>
      )}

      {/* Slot: After Sections */}
      {typeof afterSections === 'function'
        ? afterSections(slotContext)
        : afterSections}

      {/* Declarative Tabs Hub Engine */}
      {resolvedTabs.length > 0 && (
        <Row className="g-3 mb-3">
          <Col xl={12}>
            <CrudTabs
              tabs={resolvedTabs}
              tabKey={propTabKey || dConfig.tabKey || 'tab'}
              defaultTab={propDefaultTab || dConfig.defaultTab}
              can={can}
              record={record}
              reload={reload}
            />
          </Col>
        </Row>
      )}

      {/* Slot: Children (e.g. Domain-Specific Custom Cards or Nested Tables) */}
      {typeof children === 'function'
        ? children(slotContext)
        : children}

      {/* Edit Modal: Explicit component or auto-generated from formConfig */}
      {EditModal ? (
        <EditModal
          show={editModal.open}
          onHide={editModal.hide}
          record={record}
          onSubmit={handleEditSubmit}
          submitting={submitting}
          onSuccess={reload}
          guideId={dConfig?.editGuideId || (resolvedGuideId ? `${resolvedGuideId}.edit` : undefined)}
        />
      ) : (formConfig || config?.formConfig) && editModal.open ? (
        <CrudFormModal
          show={editModal.open}
          onHide={editModal.hide}
          formConfig={formConfig || config?.formConfig}
          record={record}
          isEdit={true}
          title={`Edit ${config?.modelName || 'Record'}`}
          onSubmit={handleEditSubmit}
          submitting={submitting}
          submitLabel="Save Changes"
          guideId={dConfig?.editGuideId || (resolvedGuideId ? `${resolvedGuideId}.edit` : undefined)}
        />
      ) : null}


      {/* Slot: Extra Domain Modals */}
      {typeof extraModals === 'function'
        ? extraModals(slotContext)
        : extraModals}

      {/* Global Record History & Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
