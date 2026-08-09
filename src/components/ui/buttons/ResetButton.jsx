import React from 'react'
import AppButton from '../AppButton'

const ResetButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Reset',
  variant = 'outline-secondary',
  size = 'sm',
  title = 'Reset Filters',
  className,
  style,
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
      icon="solar:restart-broken"
      title={title}
      style={{ height: 38, ...style }}
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  )
})

ResetButton.displayName = 'ResetButton'

export default ResetButton
