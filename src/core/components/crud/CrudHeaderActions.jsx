'use client';

import React from 'react';
import AppButton from '@/components/ui/AppButton';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import ResetButton from '@/components/ui/buttons/ResetButton';
import SlideActionDrawer from '@/components/ui/SlideActionDrawer';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import ExportDropdown from '@/components/ui/ExportDropdown';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import { guideAnchor, subAnchor } from '@/guidance/anchor';

/**
 * CrudHeaderActions
 *
 * Clean, decoupled page action toolbar designed specifically to slot into PageTitle actions={...}.
 * Eliminates the legacy hack where action buttons were nested inside FilterContainer
 * only to be extracted via runtime AST tree-crawling.
 *
 * @param {object} props
 * @param {object} [props.config={}] - Module configuration
 * @param {boolean} [props.hasFilters=false] - Whether the page has active filter controls
 * @param {number} [props.activeFilterCount=0] - Number of currently applied filters
 * @param {Function} [props.onResetFilters] - Handler to reset active filters
 * @param {boolean} [props.canCreate=false] - Whether user has create permission & modal exists
 * @param {Function} [props.onCreateClick] - Modal opener / create handler
 * @param {string} [props.createLabel] - Custom label for the create button
 * @param {boolean} [props.canAuditViewModel=false] - Whether model history action is enabled
 * @param {Function} [props.onOpenHistory] - Model history modal opener
 * @param {boolean} [props.canExport=false] - Whether export action is enabled
 * @param {Function} [props.onExport] - Export handler function (receives format: 'pdf' | 'excel')
 * @param {string|null} [props.exportFormat=null] - Current loading export format
 * @param {object} [props.exportCan] - Feature permission dictionary for export controls
 * @param {React.ReactNode} [props.preActions] - Pre-action toggles (e.g. Analytics / View switch)
 * @param {React.ReactNode} [props.extraActions] - Secondary actions placed in "More Actions"
 * @param {React.ReactNode} [props.secondaryActions] - Secondary actions placed in "More Actions"
 * @param {React.ReactNode} [props.children] - Additional action items
 */
export default function CrudHeaderActions({
  config = {},
  hasFilters = false,
  activeFilterCount = 0,
  onResetFilters,
  canCreate = false,
  onCreateClick,
  createLabel,
  createOptions = null,
  canAuditViewModel = false,
  onOpenHistory,
  canExport = false,
  onExport,
  exportFormat = null,
  exportCan = null,
  reportExport = null,
  canBulkUpload = false,
  onBulkUpload = null,
  onBulkHistory = null,
  onBulkSubmit = null,
  bulkCan = null,
  bulkDisabled = false,
  bulkExtraItems = null,
  bulkLabel,
  bulkVariant,
  bulkGuideId,
  bulkUploadGuideId,
  bulkInDrawer = false,
  selectedCount = 0,
  leadingActions = null,
  preActions = null,
  extraActions = null,
  secondaryActions = null,
  alwaysDrawer = false,
  guideId,
  children = null,
  className = '',
  style = {},
}) {
  const isResetDisabled = activeFilterCount === 0;
  const effectiveCreateLabel = createLabel || `Create ${config.modelName || 'Record'}`;
  const visibleCreateOptions = Array.isArray(createOptions)
    ? createOptions.filter((opt) => opt && opt.hidden !== true && opt.visible !== false)
    : [];
  const hasCreateOptions = visibleCreateOptions.length > 0;
  const showCreate = Boolean(canCreate && (Boolean(onCreateClick) || hasCreateOptions));
  const showExport = Boolean(canExport && onExport);
  const showReportExport = Boolean(
    reportExport &&
      (typeof reportExport === 'function' ||
        typeof reportExport.onClick === 'function' ||
        typeof reportExport.onPdf === 'function' ||
        typeof reportExport.onExcel === 'function')
  );
  const hasBulkExtras = Array.isArray(bulkExtraItems) && bulkExtraItems.some((item) => item?.visible !== false);
  const showBulk = Boolean((canBulkUpload && onBulkUpload) || Boolean(onBulkSubmit) || hasBulkExtras);

  const bulkDropdownElement = showBulk ? (
    <BulkActionsDropdown
      can={bulkCan || exportCan || {}}
      onUpload={canBulkUpload ? onBulkUpload : undefined}
      onHistory={canBulkUpload ? onBulkHistory : undefined}
      onSubmit={onBulkSubmit}
      extraItems={bulkExtraItems}
      label={bulkLabel}
      variant={bulkVariant}
      guideId={bulkGuideId}
      uploadGuideId={bulkUploadGuideId}
      disabled={bulkDisabled}
      selectedCount={selectedCount}
    />
  ) : null;

  // Secondary actions inside "More Actions" drawer (e.g. Model History, Export, optional drawer Bulk)
  const hasSecondaryActions = Boolean(
    canAuditViewModel ||
    showExport ||
    showReportExport ||
    (bulkInDrawer && showBulk) ||
    secondaryActions ||
    extraActions ||
    children
  );

  const hasContent = Boolean(
    preActions ||
    (hasFilters && Boolean(onResetFilters)) ||
    hasSecondaryActions ||
    showBulk ||
    showCreate
  );

  if (!hasContent) return null;

  const secondaryActionsContent = hasSecondaryActions ? (
    <>
      {canAuditViewModel && (
        <ModelHistoryButton
          show={canAuditViewModel}
          onClick={onOpenHistory}
        >
          Feature Audit History
        </ModelHistoryButton>
      )}
      {showExport && (
        <ExportDropdown
          onExport={onExport}
          can={exportCan}
          exportFormat={exportFormat}
        />
      )}
      {showReportExport && (
        typeof reportExport === 'function' || typeof reportExport?.onClick === 'function' ? (
          <AppButton
            size="sm"
            variant={reportExport?.variant || 'soft-secondary'}
            icon={reportExport?.icon || 'solar:file-download-broken'}
            disabled={Boolean(reportExport?.disabled || reportExport?.loading)}
            onClick={typeof reportExport === 'function' ? reportExport : reportExport.onClick}
            pill
          >
            {reportExport?.label || 'Export Report'}
          </AppButton>
        ) : (
          <ExportDropdown
            onExport={(fmt) => (fmt === 'excel' ? reportExport.onExcel?.() : reportExport.onPdf?.())}
            can={{
              export: Boolean(reportExport?.onPdf),
              excel_export: Boolean(reportExport?.onExcel),
            }}
            exportFormat={reportExport?.exportFormat || null}
          />
        )
      )}
      {bulkInDrawer && bulkDropdownElement}
      {secondaryActions}
      {extraActions}
      {children}
    </>
  ) : null;

  return (
    <div
      className={`d-flex flex-row justify-content-end align-items-center gap-2 crud-mobile-actions ${className}`}
      style={style}
      {...guideAnchor(guideId)}
    >
      {/* 0. Left-aligned Leading Actions (e.g. BackButton) */}
      {leadingActions && <div className="me-auto d-flex align-items-center gap-2">{leadingActions}</div>}

      {/* 1. Pre-Actions (e.g. view toggle: board vs table / analytics) */}
      {preActions}

      {/* 2. Reset Button: STRICTLY rendered ONLY when filters exist on the page! */}
      {hasFilters && Boolean(onResetFilters) && (
        <ResetButton
          {...subAnchor(guideId, 'reset')}
          onClick={onResetFilters}
          disabled={isResetDisabled}
          pill
        />
      )}

      {/* 3. More Actions Drawer for Secondary Tools (Model History, Export, Custom) */}
      {hasSecondaryActions && (
        <span className="d-inline-flex" {...subAnchor(guideId, 'more')}>
          <SlideActionDrawer
            actions={secondaryActionsContent}
            label="More Actions"
            alwaysDrawer={alwaysDrawer || Boolean(config?.alwaysDrawer || config?.alwaysShowMoreActionsDrawer)}
          />
        </span>
      )}

      {/* 4. Global Bulk Operations Dropdown (Excel, CSV, JSON) */}
      {!bulkInDrawer && bulkDropdownElement}

      {/* 5. Primary Essential Action: Create Button or Multi-Option Create Menu (Rightmost, Primary Pill) */}
      {showCreate && (
        hasCreateOptions ? (
          <span className="d-inline-flex" {...subAnchor(guideId, 'create')}>
            <RichActionDropdown
              label={effectiveCreateLabel}
              icon="solar:add-circle-broken"
              variant="primary"
              size="sm"
              items={visibleCreateOptions.map((opt) => ({
                label: opt.label,
                subtitle: opt.subtitle,
                icon: opt.icon || 'solar:add-circle-broken',
                iconVariant: opt.iconVariant || (opt.variant || 'primary').replace(/^(outline|soft)-/, ''),
                onClick: opt.onClick,
                disabled: Boolean(opt.disabled),
              }))}
            />
          </span>
        ) : (
          <AppButton
            {...subAnchor(guideId, 'create')}
            pill
            variant="primary"
            size="sm"
            onClick={onCreateClick}
            icon="solar:add-circle-broken"
          >
            <span className="d-inline d-sm-none">Create</span>
            <span className="d-none d-sm-inline">{effectiveCreateLabel}</span>
          </AppButton>
        )
      )}
    </div>
  );
}
