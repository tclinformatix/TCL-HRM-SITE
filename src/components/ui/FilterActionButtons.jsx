import React from 'react'
import AppButton from './AppButton'
import ModelHistoryButton from './ModelHistoryButton'

/**
 * A global action buttons component for table filters and general views.
 * Standardizes the design, icons, and order:
 * 1. Reset Button (defaults to variant "outline-secondary", icon "solar:restart-broken")
 * 2. Model History Button (defaults to variant "soft-secondary", icon "solar:clipboard-check-broken")
 * 3. Create Button (defaults to variant "primary", icon "solar:add-circle-broken") — primary action, rendered last/rightmost
 */
const FilterActionButtons = React.forwardRef(({
  // Container props
  className = 'd-flex justify-content-end gap-2 pb-1 flex-wrap',
  style,
  children,

  // Create Button Config
  showCreate = false,
  onCreate,
  createLabel = 'Create',
  createIcon = 'solar:add-circle-broken',
  createVariant = 'primary',
  createDisabled = false,
  createLoading = false,
  createProps = {},

  // Reset Button Config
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
  historyLabel = 'Audit History',
  historyIcon = 'solar:clipboard-check-broken',
  historyVariant = 'soft-secondary',
  historyDisabled = false,
  historyProps = {},

  ...props
}, ref) => {
  return (
    <div ref={ref} className={className} style={style} {...props}>
      {showReset && (
        <AppButton
          variant={resetVariant}
          size="sm"
          onClick={onReset}
          disabled={resetDisabled}
          loading={resetLoading}
          icon={resetIcon}
          style={{ height: 38, ...resetProps.style }}
          {...resetProps}
        >
          {resetLabel}
        </AppButton>
      )}

      {showHistory && (
        <ModelHistoryButton
          show={showHistory}
          onClick={onHistory}
          disabled={historyDisabled}
          variant={historyVariant}
          icon={historyIcon}
          style={{ height: 38, ...historyProps.style }}
          {...historyProps}
        >
          {historyLabel}
        </ModelHistoryButton>
      )}

      {children}

      {showCreate && (
        <AppButton
          variant={createVariant}
          size="sm"
          onClick={onCreate}
          disabled={createDisabled}
          loading={createLoading}
          icon={createIcon}
          style={{ height: 38, ...createProps.style }}
          {...createProps}
        >
          {createLabel}
        </AppButton>
      )}
    </div>
  )
})

FilterActionButtons.displayName = 'FilterActionButtons'

export default FilterActionButtons
