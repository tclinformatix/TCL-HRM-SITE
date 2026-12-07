'use client';

import React, { useMemo } from 'react';
import { Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import { DetailsGrid, resolvePropertyPath } from './DetailsCard';
import { guideAnchor } from '@/guidance/anchor';

/**
 * CrudDetailModal
 *
 * Declarative quick-view modal for Architecture B (Master Data / Quick View)
 * and Arch E / Arch A embedded tab row previews.
 * Built on AppModal + DetailsGrid + detail.config.js so simple master records
 * require zero custom modal JSX.
 */
export default function CrudDetailModal({
  show,
  onHide,
  record = null,
  detailConfig = {},
  detailsConfig,
  sections: propSections,
  config = {},
  can = {},
  title: propTitle,
  subtitle: propSubtitle,
  status: propStatus,
  status_display: propStatusDisplay,
  size = 'lg',
  loading = false,
  onEdit,
  onHistory,
  editLabel = 'Edit',
  historyLabel = 'Audit History',
  closeLabel = 'Close',
  footerActions = null,
  beforeSections = null,
  afterSections = null,
  guideId,
  children = null,
}) {
  const dConfig = detailsConfig || detailConfig || {};

  const resolvedTitle = useMemo(() => {
    const src = propTitle ?? dConfig.title ?? config?.detailsTitle;
    if (typeof src === 'function') {
      return record ? src(record) : `${config?.modelName || 'Record'} Details`;
    }
    if (typeof src === 'string' && src) return src;
    if (typeof config?.recordLabel === 'function' && record) {
      const lbl = config.recordLabel(record);
      if (lbl) return lbl;
    }
    if (typeof config?.recordLabel === 'string' && record?.[config.recordLabel]) {
      return record[config.recordLabel];
    }
    const id = record?.id ?? record?.pk;
    return id ? `${config?.modelName || 'Record'} #${id}` : `${config?.modelName || 'Record'} Details`;
  }, [propTitle, dConfig.title, config, record]);

  const resolvedSubtitle = useMemo(() => {
    const src = propSubtitle ?? dConfig.subtitle ?? config?.detailsSubtitle;
    if (typeof src === 'function') return record ? src(record) : '';
    if (typeof src === 'string') return src;
    return '';
  }, [propSubtitle, dConfig.subtitle, config?.detailsSubtitle, record]);

  const resolvedStatus = useMemo(() => {
    const src = propStatus ?? dConfig.status ?? config?.detailsStatus;
    if (typeof src === 'function') return record ? src(record) : undefined;
    if (typeof src === 'string') return src;
    return record?.status;
  }, [propStatus, dConfig.status, config?.detailsStatus, record]);

  const resolvedStatusDisplay = useMemo(() => {
    const src = propStatusDisplay ?? dConfig.status_display ?? config?.detailsStatusDisplay;
    if (typeof src === 'function') return record ? src(record) : undefined;
    if (typeof src === 'string') return src;
    return record?.status_display;
  }, [propStatusDisplay, dConfig.status_display, config?.detailsStatusDisplay, record]);

  const resolvedSections = useMemo(() => {
    const sectionSource = propSections || dConfig.sections || config?.detailsSections;
    let rawSections = [];
    if (typeof sectionSource === 'function') {
      if (!record) return [];
      rawSections = sectionSource(record, { can, config }) || [];
    } else if (Array.isArray(sectionSource)) {
      rawSections = sectionSource;
    }
    if (!Array.isArray(rawSections) || !record) return rawSections || [];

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
          return { ...field, value: val };
        }),
      };
    });
  }, [propSections, dConfig.sections, config, record, can]);

  const canShowEdit = Boolean(
    typeof onEdit === 'function' &&
      record &&
      (can?.update !== false) &&
      record?.can_edit !== false
  );
  const canShowHistory = Boolean(
    typeof onHistory === 'function' &&
      record &&
      (can?.auditView !== false && can?.['audit-view'] !== false)
  );

  const renderedFooter = (
    <div className="d-flex align-items-center justify-content-between w-100 gap-2 flex-wrap">
      <div className="d-flex align-items-center gap-2">
        {canShowHistory && (
          <AppButton
            size="sm"
            variant="soft-secondary"
            icon="solar:history-broken"
            onClick={() => onHistory(record)}
          >
            {historyLabel}
          </AppButton>
        )}
        {typeof footerActions === 'function'
          ? footerActions({ record, can, onHide })
          : footerActions}
      </div>

      <div className="d-flex align-items-center gap-2 ms-auto">
        {canShowEdit && (
          <AppButton
            size="sm"
            variant="soft-primary"
            icon="solar:pen-2-broken"
            onClick={() => {
              onHide?.();
              onEdit(record);
            }}
          >
            {editLabel}
          </AppButton>
        )}
        <AppButton size="sm" variant="outline-secondary" onClick={onHide}>
          {closeLabel}
        </AppButton>
      </div>
    </div>
  );

  const modalTitle = (
    <div className="d-flex align-items-center gap-2 flex-wrap">
      <span>{resolvedTitle}</span>
      {(resolvedStatus || resolvedStatusDisplay) && (
        <StatusBadge
          value={resolvedStatus || resolvedStatusDisplay}
          status_display={resolvedStatusDisplay}
        />
      )}
    </div>
  );

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={modalTitle}
      subtitle={resolvedSubtitle || undefined}
      size={size}
      footer={renderedFooter}
      {...guideAnchor(guideId)}
    >
      {loading ? (
        <div className="d-flex align-items-center justify-content-center py-5">
          <Spinner animation="border" size="sm" className="me-2 text-primary" />
          <span className="text-muted small">Loading details...</span>
        </div>
      ) : !record ? (
        <div className="text-center text-muted py-4 small">No record selected.</div>
      ) : (
        <>
          {typeof beforeSections === 'function'
            ? beforeSections({ record, can })
            : beforeSections}

          {resolvedSections.length > 0 && (
            <DetailsGrid sections={resolvedSections} record={record} />
          )}

          {typeof afterSections === 'function'
            ? afterSections({ record, can })
            : afterSections}

          {typeof children === 'function'
            ? children({ record, can })
            : children}
        </>
      )}
    </AppModal>
  );
}
