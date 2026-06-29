import React from 'react'
import AppButton from './AppButton'

const DeleteButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Delete',
  variant = 'soft-danger',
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
      icon="solar:trash-bin-trash-broken"
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  )
})

DeleteButton.displayName = 'DeleteButton'

export default DeleteButton
