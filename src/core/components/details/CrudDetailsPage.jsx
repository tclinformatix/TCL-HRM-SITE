'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from './DetailsHeader';
import { DetailsGrid } from './DetailsCard';
import { useCrudDetails } from '../../hooks/useCrudDetails';
import { ModuleActionModals } from '../../hooks/useRecordActions';
import { showToast } from '../../utils';
import CrudFormModal from '../form/CrudFormModal';

/**
 * Universal CrudDetailsPage Component

 *
 * Encapsulates the complete details page architecture:
 * - DetailsStateGuard with declarative RBAC permissions and loading/error states
 * - DetailsHeader with decoupled, auto-partitioned primary and dropdown actions
 * - Declarative DetailsGrid rendering config-driven sections schema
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
  renderHeader,
  queryOptions,
  children,
}) {
  const dConfig = detailsConfig || detailConfig || {};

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
    submitting,
    setSubmitting,
    recordActions,
    handlers,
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

  // Standard Edit Submission Handler
  const handleEditSubmit = async (formDataOrId, maybeData) => {
    const payload = maybeData !== undefined ? maybeData : formDataOrId;
    const targetId = (maybeData !== undefined && formDataOrId) ? formDataOrId : id;

    if (typeof onEditSubmit === 'function') {
      return onEditSubmit(payload, {
        editModal,
        reload,
        record,
        setSubmitting,
        targetId,
      });
    }

    setSubmitting(true);
    try {
      if (typeof api?.update !== 'function') {
        throw new Error(
          `[CrudDetailsPage] api.update is not implemented for module "${config?.featureName || 'unknown'}".`
        );
      }
      await api.update(targetId, payload);
      showToast(`${config?.modelName || 'Record'} updated successfully.`, 'success');
      editModal.hide();
      if (typeof onUpdateSuccess === 'function') {
        await onUpdateSuccess();
      }
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  // Resolve Declarative Sections Schema
  const resolvedSections = useMemo(() => {
    const sectionSource = sections || dConfig.sections || config?.detailsSections;
    if (typeof sectionSource === 'function') {
      if (!record) return [];
      return sectionSource(record, { can, config }) || [];
    }
    if (Array.isArray(sectionSource)) {
      return sectionSource;
    }
    return [];
  }, [sections, dConfig.sections, config, record, can]);

  // Resolve Declarative Actions List
  const resolvedActions = useMemo(() => {
    return propActions || dConfig.actions || config?.detailsActions || ['edit', 'delete', 'history'];
  }, [propActions, dConfig.actions, config?.detailsActions]);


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
          fallbackUrl: config?.basePath,
          actions: resolvedActions,
          record,
          can,
          handlers,
          config,
          api,
          isHrm: config?.isHrm,
          onSignatorySuccess: handleSignatorySuccess,
          reload,
        })
      ) : (
        <DetailsHeader
          title={title}
          subtitle={subtitle}
          status={resolvedStatus}
          status_display={resolvedStatusDisplay}
          fallbackUrl={config?.basePath}
          actions={resolvedActions}
          record={record}
          can={can}
          handlers={handlers}
          config={config}
          api={api}
          isHrm={config?.isHrm}
          onSignatorySuccess={handleSignatorySuccess}
        />
      )}

      {/* Slot: Before Sections */}
      {typeof beforeSections === 'function'
        ? beforeSections({ record, can, reload, isBusy: submitting })
        : beforeSections}

      {/* Declarative Details Sections Grid */}
      {resolvedSections.length > 0 && (
        <Row className="g-3 mb-3">
          <Col xl={12}>
            <DetailsGrid sections={resolvedSections} />
          </Col>
        </Row>
      )}

      {/* Slot: After Sections */}
      {typeof afterSections === 'function'
        ? afterSections({ record, can, reload, isBusy: submitting })
        : afterSections}

      {/* Slot: Children (e.g. Domain-Specific Custom Cards or Nested Tables) */}
      {typeof children === 'function'
        ? children({ record, can, reload, isBusy: submitting, editModal })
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
        />
      ) : (formConfig || config?.formConfig) ? (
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
        />
      ) : null}


      {/* Slot: Extra Domain Modals */}
      {typeof extraModals === 'function'
        ? extraModals({ record, can, reload, id })
        : extraModals}

      {/* Global Record History & Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
