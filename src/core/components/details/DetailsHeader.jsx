'use client';

import React, { useMemo, useState } from 'react';
import { Modal } from 'react-bootstrap';
import BackButton from '@/components/ui/BackButton';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import WorkflowActionModal from './WorkflowActionModal';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';
import GuideButton from '@/guidance/components/GuideButton';
import { guideAnchor, subAnchor } from '@/guidance/anchor';
import { partitionActions } from './resolveAction';

/**
 * Declarative Details Header component
 *
 * @param {object} props
 * @param {string} props.title - Entity title or record identifier
 * @param {string} [props.subtitle] - Breadcrumb or module category name
 * @param {string} [props.status] - Status string for StatusBadge
 * @param {string|Function} [props.backUrl] - Route path or onBack handler
 * @param {Array<string|object>} [props.actions=[]] - Declarative actions list
 * @param {object} [props.record={}] - Active record object
 * @param {Record<string, boolean>} [props.can={}] - RBAC permissions map
 * @param {Record<string, Function>} [props.handlers={}] - Action callbacks
 * @param {boolean} [props.actionLoading=false] - Global loading state during action dispatch
 * @param {object} [props.config] - Module configuration object (e.g. RESIGNATION_CONFIG)
 * @param {boolean} [props.isHrm] - Flag indicating HRM module
 * @param {object} [props.signatory_details] - Signatory details workflow structure
 * @param {object} [props.signatory_history] - Signatory history structure
 * @param {string|number} [props.signatoryTaskId] - Task content type id
 * @param {string|number} [props.signatoryObjectId] - Task object id
 * @param {string} [props.signatoryModelName] - Model name
 * @param {string} [props.signatoryStatus] - Status string
 * @param {string} [props.taskType] - Task type
 * @param {boolean} [props.showSignatory=true] - Toggle visibility of signatory button/modal
 * @param {Function} [props.onSignatorySuccess] - Callback when signatory action completes
 * @param {object} [props.api] - API service
 * @param {React.ReactNode} [props.children] - Additional header contents (modals, etc.)
 */
export default function DetailsHeader({
  title,
  subtitle,
  status,
  status_display,
  backUrl,
  fallbackUrl,
  onBack,
  actions = [],
  record = {},
  can = {},
  handlers = {},
  actionLoading = false,
  config,
  isHrm,
  signatory_details,
  signatory_history,
  signatoryTaskId,
  signatoryObjectId,
  signatoryStatus,
  signatoryModelName,
  taskType,
  showSignatory = true,
  onSignatorySuccess,
  api,
  currentUserId,
  canByFeature,
  guideKey,
  guideId,
  children,
}) {
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [pendingWorkflow, setPendingWorkflow] = useState(null);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);
  const [showSignatoryModal, setShowSignatoryModal] = useState(false);
  const [childModalOpen, setChildModalOpen] = useState(false);

  const isBusy = actionLoading || confirmSubmitting;

  // Back Navigation Resolver (Uses global NavigationHistory with fallbackUrl)
  const resolvedFallbackUrl =
    fallbackUrl ||
    (typeof backUrl === 'string' ? backUrl : undefined) ||
    config?.basePath ||
    '/';
  const showBackButton = onBack !== false && backUrl !== false;
  const handleBackClick =
    typeof onBack === 'function'
      ? onBack
      : typeof backUrl === 'function'
      ? backUrl
      : undefined;

  // Signatory Resolvers
  const resolvedSignatoryDetails =
    signatory_details !== undefined ? signatory_details : (record?.signatory_details || null);
  const resolvedSignatoryHistory =
    signatory_history !== undefined ? signatory_history : (record?.signatory_history || null);
  const resolvedIsHrm =
    isHrm !== undefined ? isHrm : Boolean(config?.isHrm ?? record?.is_hrm ?? true);
  const resolvedSignatoryObjectId =
    signatoryObjectId ||
    (resolvedIsHrm
      ? resolvedSignatoryDetails?.task_object_id
      : (record?.boq_budget_latest_version_pk || resolvedSignatoryDetails?.task_object_id)) ||
    record?.id ||
    record?.pk;
  const resolvedSignatoryTaskId =
    signatoryTaskId ||
    (resolvedIsHrm
      ? (resolvedSignatoryDetails?.task_content_type_id || record?.task_content_type_id)
      : (record?.signatory_task_id || record?.task_content_type_id || resolvedSignatoryDetails?.task_content_type_id)) ||
    null;
  const resolvedSignatoryModelName =
    signatoryModelName || config?.modelName || '';
  const resolvedSignatoryStatus =
    signatoryStatus ||
    record?.status_display ||
    record?.status ||
    record?.approval_status_display ||
    record?.approval_status ||
    '';
  const resolvedTaskType =
    taskType ||
    (resolvedIsHrm
      ? resolvedSignatoryDetails?.task_type
      : (resolvedSignatoryDetails?.task_type_id ?? resolvedSignatoryDetails?.task_type));

  const hasSignatories = showSignatory && hasSignatoryData(resolvedSignatoryDetails);

  // Filter out any explicit 'signatory' string from actions to prevent duplicate rendering
  const filteredActions = useMemo(() => {
    return actions.filter((act) => {
      const key = typeof act === 'string' ? act : act?.key;
      return key !== 'signatory';
    });
  }, [actions]);

  const { primaryActions, dropdownActions } = useMemo(() => {
    return partitionActions(filteredActions, {
      record,
      can,
      canByFeature,
      handlers,
      currentUserId,
    });
  }, [filteredActions, record, can, canByFeature, handlers, currentUserId]);

  const handleActionClick = (act) => {
    if (act?.disabled) return;
    const hasPromptFields = Array.isArray(act?.promptFields) && act.promptFields.length > 0;
    const needsWorkflowModal = hasPromptFields || (Boolean(act?.requiresReason) && act?.confirm !== false);

    if (needsWorkflowModal) {
      setPendingWorkflow(act);
    } else if (act?.confirm) {
      setPendingConfirm(act);
    } else if (typeof act?.handler === 'function') {
      act.handler();
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return;
    const actionToRun = pendingConfirm;
    if (typeof actionToRun.handler !== 'function') {
      setPendingConfirm(null);
      return;
    }

    try {
      setConfirmSubmitting(true);
      const res = actionToRun.handler();
      if (res && typeof res.then === 'function') {
        await res;
      }
      setPendingConfirm(null);
    } catch {
      // Errors handled by handler / toast
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const handleWorkflowSubmit = async (values, form) => {
    if (!pendingWorkflow) return;
    const actionToRun = pendingWorkflow;
    if (typeof actionToRun.handler !== 'function') {
      setPendingWorkflow(null);
      return;
    }

    try {
      setConfirmSubmitting(true);
      const res = actionToRun.handler(values, form);
      if (res && typeof res.then === 'function') {
        await res;
      }
      setPendingWorkflow(null);
    } catch {
      // Errors handled by handler / WorkflowActionModal
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const richActionItems = useMemo(() => {
    return dropdownActions.map((act) => {
      const cleanVariant = (act.variant || 'secondary').replace(/^(outline|soft)-/, '');
      return {
        label: act.label,
        icon: act.icon,
        iconVariant: cleanVariant || 'secondary',
        onClick: () => handleActionClick(act),
        disabled: isBusy || Boolean(act.disabled),
        title: act.tooltip || act.disabledReason || undefined,
      };
    });
  }, [dropdownActions, isBusy]);

  const handleCloseSignatoryModal = () => {
    setShowSignatoryModal(false);
  };

  const hasMeta = Boolean(guideKey || status || status_display);
  const hasActions = Boolean(
    primaryActions.length > 0 ||
    hasSignatories ||
    children ||
    dropdownActions.length > 0
  );

  return (
    <div
      className="page-title-box details-header-box mb-3"
      {...guideAnchor(guideId)}
    >
      <div className={`details-header-inner ${showBackButton ? '' : 'details-header-no-back'}`.trim()}>
        <div className="details-header-left">
          {showBackButton && (
            <div className="details-header-back">
              <BackButton
                fallbackUrl={resolvedFallbackUrl}
                onClick={handleBackClick}
              />
            </div>
          )}
          <div className="details-header-main">
            <div className="details-header-title-row">
              <h4 className="details-header-title mb-0 fw-bold">{title}</h4>
              {hasMeta && (
                <div className="details-header-meta">
                  {guideKey && <GuideButton guideKey={guideKey} />}
                  {(status || status_display) && (
                    <StatusBadge
                      value={status || record?.status || status_display}
                      status_display={status_display || record?.status_display}
                    />
                  )}
                </div>
              )}
            </div>
            {subtitle && (
              <div className="details-header-subtitle text-muted small fw-medium mt-1">
                {subtitle}
              </div>
            )}
          </div>
        </div>

        {hasActions && (
          <div className="details-header-actions" {...subAnchor(guideId, 'actions')}>
            {/* Primary Outside Actions */}
            {primaryActions.map((act) => (
              <AppButton
                key={act.key}
                variant={act.variant || 'primary'}
                size={act.size || 'sm'}
                onClick={() => handleActionClick(act)}
                disabled={isBusy || Boolean(act.disabled)}
                title={act.tooltip || act.disabledReason || undefined}
                icon={act.icon}
              >
                {act.label}
              </AppButton>
            ))}

            {/* Standalone Signatory Approvals Button */}
            {hasSignatories && (
              <AppButton
                key="action-signatory"
                variant="soft-primary"
                size="sm"
                onClick={() => setShowSignatoryModal(true)}
                disabled={isBusy}
                icon="solar:users-group-two-rounded-broken"
                className="d-inline-flex align-items-center text-nowrap gap-1"
              >
                <span>Signatory Approvals</span>
              </AppButton>
            )}

            {/* Extra Custom Action Buttons / Children */}
            {children}

            {/* Promoted Single Action (When only 1 action in dropdown, render directly instead of a 1-item dropdown) */}
            {dropdownActions.length === 1 && (
              <AppButton
                key={dropdownActions[0].key}
                variant={
                  dropdownActions[0].variant === 'secondary'
                    ? 'outline-secondary'
                    : dropdownActions[0].variant || 'outline-secondary'
                }
                size="sm"
                onClick={() => handleActionClick(dropdownActions[0])}
                disabled={isBusy || Boolean(dropdownActions[0].disabled)}
                title={dropdownActions[0].tooltip || dropdownActions[0].disabledReason || undefined}
                icon={dropdownActions[0].icon}
                className="d-inline-flex align-items-center text-nowrap gap-1"
              >
                {dropdownActions[0].label}
              </AppButton>
            )}

            {/* Styled Rich Dropdown Menu Actions (When 2 or more actions available) */}
            {dropdownActions.length > 1 && (
              <RichActionDropdown
                label="Actions"
                icon="solar:menu-dots-bold"
                variant="outline-secondary"
                size="sm"
                disabled={isBusy}
                items={richActionItems}
              />
            )}
          </div>
        )}
      </div>

      {/* Signatory Approvals Modal */}
      {hasSignatories && showSignatoryModal && (
        <Modal
          show={showSignatoryModal}
          onHide={handleCloseSignatoryModal}
          size="lg"
          dialogClassName="modal-fixed-height"
          centered
          className={childModalOpen ? 'd-none' : ''}
          backdropClassName={childModalOpen ? 'd-none' : ''}
        >
          <Modal.Body>
            <SignatoryCard
              asModal
              onModalClose={handleCloseSignatoryModal}
              signatory_details={resolvedSignatoryDetails}
              signatory_history={resolvedSignatoryHistory}
              objectId={resolvedSignatoryObjectId}
              taskId={resolvedSignatoryTaskId}
              modelName={resolvedSignatoryModelName}
              status={resolvedSignatoryStatus}
              uiPermissions={can}
              api={api}
              onActionSuccess={async (result) => {
                handleCloseSignatoryModal();
                if (typeof onSignatorySuccess === 'function') {
                  await onSignatorySuccess(result);
                } else if (typeof handlers?.onSuccess === 'function') {
                  await handlers.onSuccess(result);
                } else if (typeof handlers?.reload === 'function') {
                  await handlers.reload();
                } else if (typeof handlers?.refetch === 'function') {
                  await handlers.refetch();
                }
              }}
              isHrm={resolvedIsHrm}
              taskType={resolvedTaskType}
              onChildModalToggle={setChildModalOpen}
            />
          </Modal.Body>
        </Modal>
      )}

      {/* Declarative Workflow Modal for Actions Requiring a Reason or Prompt Fields */}
      {pendingWorkflow && (
        <WorkflowActionModal
          show={Boolean(pendingWorkflow)}
          onHide={() => {
            if (!isBusy) {
              setPendingWorkflow(null);
            }
          }}
          onSubmit={handleWorkflowSubmit}
          submitting={isBusy}
          title={
            (typeof pendingWorkflow.confirm === 'object' && pendingWorkflow.confirm.title) ||
            pendingWorkflow.modalTitle ||
            pendingWorkflow.label
          }
          message={
            (typeof pendingWorkflow.confirm === 'object' && pendingWorkflow.confirm.message) ||
            pendingWorkflow.modalMessage ||
            `Please confirm and provide details to ${pendingWorkflow.label?.toLowerCase() || 'perform this action'}.`
          }
          itemName={typeof title === 'string' ? title : ''}
          submitLabel={
            (typeof pendingWorkflow.confirm === 'object' &&
              (pendingWorkflow.confirm.confirmLabel || pendingWorkflow.confirm.actionName)) ||
            pendingWorkflow.submitLabel ||
            pendingWorkflow.label
          }
          variant={
            (typeof pendingWorkflow.confirm === 'object' && pendingWorkflow.confirm.variant) ||
            pendingWorkflow.variant ||
            'primary'
          }
          icon={
            (typeof pendingWorkflow.confirm === 'object' && pendingWorkflow.confirm.icon) ||
            pendingWorkflow.icon ||
            'solar:shield-warning-broken'
          }
          irreversible={
            typeof pendingWorkflow.confirm === 'object' && pendingWorkflow.confirm.irreversible !== undefined
              ? pendingWorkflow.confirm.irreversible
              : Boolean(pendingWorkflow.irreversible)
          }
          requiresReason={Boolean(pendingWorkflow.requiresReason)}
          reasonField={pendingWorkflow.reasonField || 'reason'}
          reasonLabel={pendingWorkflow.reasonLabel || 'Reason'}
          reasonPlaceholder={pendingWorkflow.reasonPlaceholder}
          reasonRequired={pendingWorkflow.reasonRequired !== false}
          minReasonLength={pendingWorkflow.minReasonLength || 1}
          promptFields={pendingWorkflow.promptFields || []}
          schema={pendingWorkflow.schema || null}
          defaultValues={pendingWorkflow.defaultValues || null}
          utilsApi={api?.getUtils}
          record={record}
          guideId={guideId ? `${guideId}.${pendingWorkflow.key}` : undefined}
        />
      )}

      {/* Declarative Action Confirmation Modal for Mutating Actions */}
      {pendingConfirm && (
        <ActionConfirmModal
          show={Boolean(pendingConfirm)}
          onHide={() => {
            if (!isBusy) {
              setPendingConfirm(null);
            }
          }}
          onConfirm={handleConfirmAction}
          title={
            (typeof pendingConfirm.confirm === 'object' && pendingConfirm.confirm.title) ||
            `Confirm ${pendingConfirm.label}`
          }
          actionName={
            (typeof pendingConfirm.confirm === 'object' &&
              (pendingConfirm.confirm.confirmLabel || pendingConfirm.confirm.actionName)) ||
            pendingConfirm.label
          }
          variant={
            (typeof pendingConfirm.confirm === 'object' && pendingConfirm.confirm.variant) ||
            (pendingConfirm.variant === 'outline-danger' ? 'danger' : pendingConfirm.variant) ||
            'primary'
          }
          icon={
            (typeof pendingConfirm.confirm === 'object' && pendingConfirm.confirm.icon) ||
            pendingConfirm.icon ||
            'solar:question-broken'
          }
          message={
            (typeof pendingConfirm.confirm === 'object' && pendingConfirm.confirm.message) ||
            `Are you sure you want to ${pendingConfirm.label?.toLowerCase() || 'perform this action'}?`
          }
          itemName={typeof title === 'string' ? title : ''}
          submitting={isBusy}
          irreversible={
            typeof pendingConfirm.confirm === 'object' && pendingConfirm.confirm.irreversible !== undefined
              ? pendingConfirm.confirm.irreversible
              : true
          }
        />
      )}
    </div>
  );
}
