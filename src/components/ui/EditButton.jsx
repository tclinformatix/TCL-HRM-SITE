import React from 'react';
import AppButton from '@/components/ui/AppButton';

/**
 * Standardized reusable Edit / Add Button for section card headers
 */
const EditButton = React.forwardRef(({
  onClick,
  disabled = false,
  loading = false,
  label = 'Edit Info',
  isAdd = false,
  variant = 'soft-primary',
  size = 'sm',
  icon,
  className,
  type = 'button',
  ...props
}, ref) => {
  const defaultIcon = isAdd ? 'solar:add-circle-broken' : 'solar:pen-2-broken';

  return (
    <AppButton
      ref={ref}
      variant={variant}
      size={size}
      onClick={onClick}
      disabled={disabled}
      loading={loading}
      type={type}
      icon={icon || defaultIcon}
      className={className}
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  );
});

EditButton.displayName = 'EditButton';

export default EditButton;
