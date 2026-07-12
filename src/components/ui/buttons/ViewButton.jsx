import React from 'react'
import AppButton from '../AppButton'

const ViewButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label,
  variant = 'soft-info',
  size = 'sm',
  title = 'View',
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
      icon="solar:eye-broken"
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

ViewButton.displayName = 'ViewButton'

export default ViewButton
