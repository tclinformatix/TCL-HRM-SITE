'use client';

import React from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CardEditActions from '@/components/ui/CardEditActions';
import StatusBadge from '@/components/ui/StatusBadge';
import { useLayoutContext } from '@/context/useLayoutContext';

/**
 * Standardized single field display in Employee Detail sections
 */
export const EmployeeDetailField = ({ label, value, custom, mono = false, colSpan }) => {
  const { theme } = useLayoutContext();
  const isDark = theme === 'dark';

  return (
    <div style={colSpan ? { gridColumn: `span ${colSpan}` } : undefined}>
      <div
        className="text-muted"
        style={{
          fontSize: '0.75rem',
          fontWeight: 500,
          marginBottom: 3,
          userSelect: 'none',
        }}
      >
        {label}
      </div>
      {custom ? (
        custom
      ) : (
        <div
          style={{
            fontSize: '0.875rem',
            fontWeight: 600,
            color: isDark ? '#f8fafc' : '#1e293b',
            fontFamily: mono ? 'monospace' : 'inherit',
            wordBreak: 'break-word',
          }}
        >
          {value != null && value !== '' ? value : <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>}
        </div>
      )}
    </div>
  );
};

/**
 * Standardized status badge delegating to the ERP global StatusBadge
 */
export const EmployeeStatusBadge = ({ status, className, style }) => {
  return <StatusBadge value={status} className={className} style={style} />;
};

/**
 * Simplistic, clean EmployeeSectionCard Component
 */
const EmployeeSectionCard = ({
  title,
  icon = 'solar:case-broken',
  headerActions = null,
  isEditing = false,
  onEdit,
  onCancel,
  onSave,
  submitting = false,
  canUpdate = true,
  canCreate = false,
  hasData = true,
  editLabel = 'Edit Info',
  addLabel = 'Add Info',
  extraActions = null,
  fields = [],
  children,
  editContent,
  editForm,
  className = '',
  style = {},
}) => {
  const { theme } = useLayoutContext();
  const isDark = theme === 'dark';

  return (
    <div
      className={className}
      style={{
        borderRadius: '8px',
        border: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
        background: isDark ? '#1e293b' : '#ffffff',
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Card Header */}
      <div
        style={{
          padding: '12px 18px',
          borderBottom: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
          background: isDark ? '#1e293b' : '#fafafa',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div className="d-flex align-items-center gap-2">
          {icon && <IconifyIcon icon={icon} className="fs-17 text-secondary" />}
          <span
            style={{
              fontWeight: 600,
              fontSize: '0.875rem',
              color: isDark ? '#f1f5f9' : '#111827',
            }}
          >
            {title}
          </span>
        </div>

        {/* Action Buttons */}
        {headerActions !== null ? (
          headerActions
        ) : (
          <CardEditActions
            isEditing={isEditing}
            onEdit={onEdit}
            onCancel={onCancel}
            onSave={onSave}
            submitting={submitting}
            canUpdate={canUpdate}
            canCreate={canCreate}
            hasData={hasData}
            editLabel={editLabel}
            addLabel={addLabel}
            extraActions={extraActions}
          />
        )}
      </div>

      {/* Card Body */}
      <div style={{ padding: '18px 20px' }}>
        {isEditing ? (
          editContent || editForm
        ) : children ? (
          children
        ) : fields && fields.length > 0 ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '16px 20px',
            }}
          >
            {fields.map((f, i) => (
              <EmployeeDetailField
                key={i}
                label={f.label}
                value={f.value}
                custom={f.custom}
                mono={f.mono}
                colSpan={f.colSpan}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default EmployeeSectionCard;

