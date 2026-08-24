import React from 'react';
import AppButton from './AppButton';

const CancelButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Cancel',
  variant = 'soft-danger',
  size = 'xs',
  icon = 'solar:close-circle-broken',
  className = 'px-2.5 fw-semibold rounded-2',
  style,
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
      style={{
        height: '30px',
        fontSize: '0.78rem',
        ...style,
      }}
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  );
});

CancelButton.displayName = 'CancelButton';

export default CancelButton;
