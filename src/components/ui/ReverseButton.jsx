import React from 'react'
import AppButton from './AppButton'

const ReverseButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Reverse',
  variant = 'soft-danger',
  size = 'sm',
  icon = 'solar:restart-broken',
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

ReverseButton.displayName = 'ReverseButton'

export default ReverseButton
