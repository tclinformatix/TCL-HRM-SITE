'use client';

import React from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CardEditActions from '@/components/ui/CardEditActions';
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
        style={{
          fontSize: '0.65rem',
          fontWeight: 700,
          color: isDark ? '#64748b' : '#94a3b8',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          marginBottom: 4,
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
            fontSize: '0.85rem',
            fontWeight: 700,
            color: isDark ? '#e2e8f0' : '#1e293b',
            fontFamily: mono ? 'monospace' : 'inherit',
            wordBreak: 'break-word',
          }}
        >
          {value != null && value !== '' ? value : '—'}
        </div>
      )}
    </div>
  );
};

/**
 * Standardized status pill badge
 */
export const EmployeeStatusBadge = ({ status }) => {
  const getBadgeStyle = () => {
    switch (status) {
      case 'Active':
        return { background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0' };
      case 'Inactive':
        return { background: '#f1f5f9', color: '#64748b', border: '1px solid #e2e8f0' };
      case 'On Leave':
        return { background: '#fef9c3', color: '#a16207', border: '1px solid #fde68a' };
      case 'Resigned':
        return { background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' };
      case 'Terminated':
        return { background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca' };
      default:
        return { background: '#f1f5f9', color: '#64748b', border: '1px solid #e2e8f0' };
    }
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: '0.75rem',
        fontWeight: 700,
        padding: '3px 10px',
        borderRadius: '20px',
        ...getBadgeStyle(),
      }}
    >
      <span style={{ width: 5, height: 5, borderRadius: '50%', display: 'inline-block', background: 'currentColor' }} />
      {status || 'Unknown'}
    </span>
  );
};

/**
 * Reusable EmployeeSectionCard Component
 * Encapsulates header styling, accent borders, dark mode, action bars, and field layouts.
 */
const EmployeeSectionCard = ({
  title,
  icon = 'solar:case-bold-duotone',
  iconGradient = 'linear-gradient(135deg, #1e3a8a, #3b5bdb)',
  accentColor = '#1e3a8a',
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
  className = '',
  style = {},
}) => {
  const { theme } = useLayoutContext();
  const isDark = theme === 'dark';

  return (
    <div
      className={className}
      style={{
        borderRadius: '12px',
        border: isDark ? '1px solid #1e293b' : '1px solid #e0e7ff',
        borderLeft: `4px solid ${accentColor}`,
        background: isDark ? '#0b1329' : '#ffffff',
        boxShadow: isDark ? '0 1px 4px rgba(0,0,0,0.3)' : '0 1px 4px rgba(30,58,138,0.05)',
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Card Header */}
      <div
        style={{
          padding: '12px 18px',
          borderBottom: isDark ? '1px solid #1e293b' : '1px solid #e0e7ff',
          background: isDark ? '#0f172a' : '#f8faff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div className="d-flex align-items-center gap-2">
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '8px',
              flexShrink: 0,
              background: iconGradient,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <IconifyIcon icon={icon} style={{ fontSize: '0.9rem', color: '#fff' }} />
          </div>
          <span
            style={{
              fontWeight: 700,
              fontSize: '0.82rem',
              color: isDark ? '#93c5fd' : '#1e3a8a',
              letterSpacing: '-0.1px',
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
      <div style={{ padding: '16px 18px' }}>
        {isEditing ? (
          editContent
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
