import React from 'react'
import AppButton from './AppButton'

const CancelButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Cancel',
  variant = 'soft-danger',
  size = 'sm',
  icon = 'solar:close-circle-broken',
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
      icon={icon}
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  )
})

CancelButton.displayName = 'CancelButton'

export default CancelButton
