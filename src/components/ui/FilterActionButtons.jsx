'use client'

import React from 'react'
import AppButton from './AppButton'
import ModelHistoryButton from './ModelHistoryButton'
import ResetButton from './buttons/ResetButton'
import SlideActionDrawer from './SlideActionDrawer'
import { guideAnchor, subAnchor } from '@/guidance/anchor'

/**
 * A global action buttons component for table filters and general views.
 * Standardizes the design, icons, and order:
 * 1. preActions (e.g. Summary / Show Analytics view toggle)
 * 2. Standalone Reset Button (only when rendered standalone outside FilterContainer)
 * 3. Global "More Actions" Drawer (secondary actions: ModelHistoryButton, custom extra actions)
 * 4. Create Button (primary action, rendered last/rightmost)
 *
 * `guideId` (e.g. 'company.filters') anchors the bar and its buttons for the
 * page guide: `<guideId>`, `.create`, `.reset`, `.more`.
 */
const FilterActionButtons = React.forwardRef(({
  // Container props
  className = '',
  style,
  children,
  prefixActions = null,
  preActions = null,
  suffixActions = null,
  postActions = null,
  createAction = null,
  customCreate = null,

  // Create Button Config
  showCreate = false,
  onCreate,
  createLabel = 'Create',
  createIcon = 'solar:add-circle-broken',
  createVariant = 'primary',
  createDisabled = false,
  createLoading = false,
  createProps = {},

  // Reset Button Config (for standalone usage outside FilterContainer)
  showReset = false,
  onReset,
  resetLabel = 'Reset',
  resetIcon = 'solar:restart-broken',
  resetVariant = 'outline-secondary',
  resetDisabled = false,
  resetLoading = false,
  resetProps = {},

  // Model History Button Config
  showHistory = false,
  onHistory,
  historyLabel = 'Feature Audit History',
  historyIcon = 'solar:clipboard-check-broken',
  historyVariant = 'soft-secondary',
  historyDisabled = false,
  historyProps = {},

  // More Actions Drawer Config
  drawerLabel = 'More Actions',
  drawerCloseLabel = 'Close',

  guideId,

  ...props
}, ref) => {
  const effectivePreActions = preActions || prefixActions
  const effectiveCreateAction = createAction || customCreate
  const effectivePostActions = postActions || suffixActions

  // Check for secondary actions to place inside More Actions drawer
  const hasValidChildren = React.Children.toArray(children).some(Boolean)
  const hasSecondaryActions = Boolean(showHistory || hasValidChildren)

  const secondaryActionsContent = hasSecondaryActions ? (
    <>
      {showHistory && (
        <ModelHistoryButton
          show={showHistory}
          onClick={onHistory}
          disabled={historyDisabled}
          variant={historyVariant}
          icon={historyIcon}
          style={{ height: '34px', ...historyProps.style }}
          {...historyProps}
        >
          {historyLabel}
        </ModelHistoryButton>
      )}
      {children}
    </>
  ) : null

  return (
    <div
      ref={ref}
      className={`d-flex flex-row flex-wrap justify-content-end align-items-center gap-2 w-100 ${className}`}
      style={style}
      data-filter-actions="true"
      {...guideAnchor(guideId)}
      {...props}
    >
      {/* 1. Pre-Actions (e.g. Summary / Analytics toggle) */}
      {effectivePreActions}

      {/* Standalone Reset (only if rendered standalone outside FilterContainer) */}
      {showReset && (
        <ResetButton
          variant={resetVariant}
          onClick={onReset}
          disabled={resetDisabled}
          loading={resetLoading}
          label={resetLabel}
          icon={resetIcon}
          style={{ height: '34px', borderRadius: '50rem', ...resetProps.style }}
          {...subAnchor(guideId, 'reset')}
          {...resetProps}
        />
      )}

      {/* 2. Global Sliding "More Actions" Drawer for Secondary Actions */}
      {hasSecondaryActions && (
        <span className="d-inline-flex" {...subAnchor(guideId, 'more')}>
        <SlideActionDrawer
          actions={secondaryActionsContent}
          label={drawerLabel}
          closeLabel={drawerCloseLabel}
        />
        </span>
      )}

      {/* 3. Essential Primary Action: Create Button or Custom Create Action */}
      {showCreate && (
        <AppButton
          pill
          variant={createVariant}
          size="sm"
          onClick={onCreate}
          disabled={createDisabled}
          loading={createLoading}
          icon={createIcon}
          style={{ height: '34px', fontSize: '12.5px', fontWeight: '600', ...createProps.style }}
          {...subAnchor(guideId, 'create')}
          {...createProps}
        >
          {createLabel}
        </AppButton>
      )}

      {effectiveCreateAction}

      {/* 4. Post / Suffix Actions */}
      {effectivePostActions}
    </div>
  )
})

FilterActionButtons.displayName = 'FilterActionButtons'

export default FilterActionButtons
