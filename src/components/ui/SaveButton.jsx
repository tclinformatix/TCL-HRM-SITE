import React from 'react';
import AppButton from './AppButton';

const SaveButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Save',
  variant = 'primary',
  size = 'sm',
  icon = 'solar:diskette-bold',
  className,
  type = 'button',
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
      type={type}
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  );
});

SaveButton.displayName = 'SaveButton';

export default SaveButton;
