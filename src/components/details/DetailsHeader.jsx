'use client';

import React, { useMemo } from 'react';
import { Row, Col, Dropdown } from 'react-bootstrap';
import BackButton from '@/components/ui/BackButton';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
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

  return (
    <div className="details-header mb-3">
      <Row className="align-items-center g-2">
        <Col className="d-flex align-items-center gap-2">
          {backUrl && <BackButton href={typeof backUrl === 'string' ? backUrl : undefined} onClick={typeof backUrl === 'function' ? backUrl : undefined} />}
          <div>
            {subtitle && <div className="text-muted small fw-medium">{subtitle}</div>}
            <div className="d-flex align-items-center gap-2">
              <h4 className="mb-0 fw-bold">{title}</h4>
              {status && <StatusBadge status={status} />}
            </div>
          </div>
        </Col>

        <Col xs="auto" className="d-flex align-items-center gap-2">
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

          {/* Dropdown Menu Actions */}
          {dropdownActions.length > 0 && (
            <Dropdown align="end">
              <Dropdown.Toggle
                variant="outline-secondary"
                id="dropdown-details-actions"
                disabled={actionLoading}
                className="d-flex align-items-center gap-1"
              >
                <span>Actions</span>
              </Dropdown.Toggle>

              <Dropdown.Menu>
                {dropdownActions.map((act) => (
                  <Dropdown.Item
                    key={act.key}
                    onClick={act.handler}
                    className={`d-flex align-items-center gap-2 ${act.variant === 'danger' ? 'text-danger' : ''}`}
                  >
                    {act.icon && <IconifyIcon icon={act.icon} />}
                    <span>{act.label}</span>
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown>
          )}

          {children}
        </Col>
      </Row>
    </div>
  );
}
