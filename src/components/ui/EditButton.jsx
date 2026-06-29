import React from 'react'
import AppButton from './AppButton'

const EditButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Edit',
  variant = 'soft-warning',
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
      icon="solar:pen-2-broken"
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  )
})

EditButton.displayName = 'EditButton'

export default EditButton
