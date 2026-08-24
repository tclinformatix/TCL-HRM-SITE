import React from 'react';
import AppButton from './AppButton';

const SaveButton = React.forwardRef(({
  onClick,
  disabled,
  loading,
  label = 'Save',
  variant = 'primary',
  size = 'xs',
  icon = 'solar:diskette-bold',
  className = 'px-3 fw-semibold rounded-2',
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
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b5bdb 100%)',
        borderColor: '#1e3a8a',
        boxShadow: '0 2px 6px rgba(30, 58, 138, 0.25)',
        ...style,
      }}
      {...props}
    >
      <span>{label}</span>
    </AppButton>
  );
});

SaveButton.displayName = 'SaveButton';

export default SaveButton;
