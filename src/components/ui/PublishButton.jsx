import React from 'react'
import AppButton from './AppButton'

const PublishButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Publish',
  variant = 'success',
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

PublishButton.displayName = 'PublishButton'

export default PublishButton
