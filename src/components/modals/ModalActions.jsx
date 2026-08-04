import React from 'react'
import AppButton from '@/components/ui/AppButton'

/**
 * A global action buttons component for Modal.Footer content.
 * Standardizes the design and order:
 * - leftSlot: optional utility action (e.g. History), rendered flush-left
 * - Cancel Button (defaults to variant "outline-secondary")
 * - Primary Button (defaults to variant "primary"), rendered last/rightmost
 */
const ModalActions = React.forwardRef(({
  // Container props
  className = 'd-flex align-items-center justify-content-between w-100',
  style,
  children,

  // Optional utility action rendered flush-left (e.g. History)
  leftSlot,

  // Cancel Button Config
  onCancel,
  cancelLabel = 'Cancel',
  cancelVariant = 'outline-secondary',
  cancelDisabled = false,
  cancelProps = {},

  // Primary Button Config
  primaryLabel = 'Save',
  onPrimarySubmit,
  primaryVariant = 'primary',
  primaryType = 'submit',
  primaryLoading = false,
  primaryDisabled = false,
  primaryIcon,
  primaryProps = {},

  ...props
}, ref) => {
  return (
    <div ref={ref} className={className} style={style} {...props}>
      <div className="d-flex align-items-center gap-2">{leftSlot}</div>

      <div className="d-flex align-items-center gap-2">
        <AppButton
          type="button"
          variant={cancelVariant}
          onClick={onCancel}
          disabled={cancelDisabled}
          {...cancelProps}
        >
          {cancelLabel}
        </AppButton>

        <AppButton
          type={primaryType}
          variant={primaryVariant}
          onClick={primaryType === 'submit' ? undefined : onPrimarySubmit}
          loading={primaryLoading}
          disabled={primaryDisabled}
          icon={primaryIcon}
          {...primaryProps}
        >
          {primaryLabel}
        </AppButton>

        {children}
      </div>
    </div>
  )
})

ModalActions.displayName = 'ModalActions'

export default ModalActions
