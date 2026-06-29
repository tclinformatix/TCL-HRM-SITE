import React from 'react'
import AppButton from './AppButton'

const ResubmitButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Resubmit',
  variant = 'info',
  size = 'sm',
  icon = 'solar:check-circle-broken',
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

ResubmitButton.displayName = 'ResubmitButton'

export default ResubmitButton
