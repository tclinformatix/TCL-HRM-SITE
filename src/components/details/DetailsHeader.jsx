'use client';

import React, { useMemo, useState } from 'react';
import BackButton from '@/components/ui/BackButton';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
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
 * @param {React.ReactNode} [props.children] - Additional header contents (modals, etc.)
 */
export default function DetailsHeader({
  title,
  subtitle,
  status,
  backUrl,
  actions = [],
  record = {},
  can = {},
  handlers = {},
  actionLoading = false,
  children,
}) {
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  const isBusy = actionLoading || confirmSubmitting;

  const { primaryActions, dropdownActions } = useMemo(() => {
    return partitionActions(actions, { record, can, handlers });
  }, [actions, record, can, handlers]);

  const handleActionClick = (act) => {
    if (act?.confirm) {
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

  const richActionItems = useMemo(() => {
    return dropdownActions.map((act) => ({
      label: act.label,
      icon: act.icon,
      iconVariant: act.variant === 'danger' ? 'danger' : act.variant || 'secondary',
      onClick: () => handleActionClick(act),
      disabled: isBusy,
    }));
  }, [dropdownActions, isBusy]);

  return (
    <div className="page-title-box align-items-center pt-3 pb-2 mb-3">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 w-100">
        <div className="d-flex align-items-center gap-2 min-w-0">
          {backUrl && (
            <BackButton
              href={typeof backUrl === 'string' ? backUrl : undefined}
              onClick={typeof backUrl === 'function' ? backUrl : undefined}
            />
          )}
          <div>
            {subtitle && <div className="text-muted small fw-medium">{subtitle}</div>}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h4 className="mb-0 fw-bold">{title}</h4>
              {status && <StatusBadge value={status} />}
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 ms-auto flex-wrap">
          {/* Primary Outside Actions */}
          {primaryActions.map((act) => (
            <AppButton
              key={act.key}
              variant={act.variant || 'primary'}
              onClick={() => handleActionClick(act)}
              disabled={isBusy}
              icon={act.icon}
            >
              {act.label}
            </AppButton>
          ))}

          {/* Styled Rich Dropdown Menu Actions */}
          {richActionItems.length > 0 && (
            <RichActionDropdown
              label="Actions"
              icon="solar:menu-dots-bold"
              variant="outline-secondary"
              size="sm"
              disabled={isBusy}
              items={richActionItems}
            />
          )}

          {children}
        </div>
      </div>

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
