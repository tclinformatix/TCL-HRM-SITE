'use client';

import React from 'react';
import AppButton from '@/components/ui/AppButton';
import ResetButton from '@/components/ui/buttons/ResetButton';
import SlideActionDrawer from '@/components/ui/SlideActionDrawer';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';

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
  canAuditViewModel = false,
  onOpenHistory,
  preActions = null,
  extraActions = null,
  secondaryActions = null,
  children = null,
}) {
  const isResetDisabled = activeFilterCount === 0;
  const effectiveCreateLabel = createLabel || `Create ${config.modelName || 'Record'}`;

  // Secondary actions inside "More Actions" drawer (e.g. Model History, Export)
  const hasSecondaryActions = Boolean(canAuditViewModel || secondaryActions || extraActions || children);

  const secondaryActionsContent = hasSecondaryActions ? (
    <>
      {canAuditViewModel && (
        <ModelHistoryButton
          show={canAuditViewModel}
          onClick={onOpenHistory}
          style={{ height: '34px' }}
        >
          Feature Audit History
        </ModelHistoryButton>
      )}
      {secondaryActions}
      {extraActions}
      {children}
    </>
  ) : null;

  return (
    <div className="d-flex flex-row flex-wrap justify-content-end align-items-center gap-2">
      {/* 1. Pre-Actions (e.g. view toggle: board vs table / analytics) */}
      {preActions}

      {/* 2. Reset Button: STRICTLY rendered ONLY when filters exist on the page! */}
      {hasFilters && Boolean(onResetFilters) && (
        <ResetButton
          onClick={onResetFilters}
          disabled={isResetDisabled}
          style={{ height: '34px', borderRadius: '50rem' }}
        />
      )}

      {/* 3. More Actions Drawer for Secondary Tools (Model History, Export, Custom) */}
      {hasSecondaryActions && (
        <SlideActionDrawer
          actions={secondaryActionsContent}
          label="More Actions"
        />
      )}

      {/* 4. Primary Essential Action: Create Button (Rightmost, Primary Pill) */}
      {canCreate && Boolean(onCreateClick) && (
        <AppButton
          pill
          variant="primary"
          size="sm"
          onClick={onCreateClick}
          icon="solar:add-circle-broken"
        >
          {effectiveCreateLabel}
        </AppButton>
      )}
    </div>
  );
}
