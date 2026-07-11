import React from 'react'
import AppButton from '../AppButton'

const EditButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label,
  variant = 'soft-secondary',
  size = 'sm',
  title = 'Edit',
  iconOnly = true,
  className,
  ...props
}, ref) => {
  const isIconOnly = iconOnly && !label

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
      title={title}
      style={isIconOnly ? { width: '32px', height: '32px', padding: 0 } : undefined}
      {...props}
    >
      {!isIconOnly && <span>{label || title}</span>}
    </AppButton>
  )
})

EditButton.displayName = 'EditButton'

export default EditButton
