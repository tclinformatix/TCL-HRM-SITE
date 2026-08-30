import React from 'react'
import AppButton from './AppButton'

const HistoryButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Record Audit History',
  variant = 'soft-secondary',
  size = 'sm',
  className,
  ...props
}, ref) => {
  return (
    <AppButton
      ref={ref}
      variant={variant}
      size={size}
      onClick={onClick}
      disabled={disabled}
      loading={loading}
      className={className}
      icon="solar:history-broken"
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  )
})

HistoryButton.displayName = 'HistoryButton'

export default HistoryButton
