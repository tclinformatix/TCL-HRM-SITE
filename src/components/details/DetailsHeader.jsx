'use client';

import React, { useMemo } from 'react';
import BackButton from '@/components/ui/BackButton';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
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
  const { primaryActions, dropdownActions } = useMemo(() => {
    return partitionActions(actions, { record, can, handlers });
  }, [actions, record, can, handlers]);

  const richActionItems = useMemo(() => {
    return dropdownActions.map((act) => ({
      label: act.label,
      icon: act.icon,
      iconVariant: act.variant === 'danger' ? 'danger' : act.variant || 'secondary',
      onClick: act.handler,
      disabled: actionLoading,
    }));
  }, [dropdownActions, actionLoading]);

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
              onClick={act.handler}
              disabled={actionLoading}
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
              disabled={actionLoading}
              items={richActionItems}
            />
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
