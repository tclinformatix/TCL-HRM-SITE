import React from 'react'
import AppButton from '../AppButton'

const DeleteButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label,
  variant = 'soft-danger',
  size = 'sm',
  title = 'Delete',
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
      icon="solar:trash-bin-trash-broken"
      title={title}
      style={isIconOnly ? {
 width: '32px',
height: '32px',
padding: 0 
} : undefined}
      {...props}
    >
      {!isIconOnly && <span>{label || title}</span>}
    </AppButton>
  )
})

DeleteButton.displayName = 'DeleteButton'

export default DeleteButton
