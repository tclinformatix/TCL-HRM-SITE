import React from 'react'
import AppButton from './AppButton'

const SubmitButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Submit',
  variant = 'soft-success',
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

SubmitButton.displayName = 'SubmitButton'

export default SubmitButton
