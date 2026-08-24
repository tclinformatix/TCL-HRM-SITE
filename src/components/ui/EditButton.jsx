'use client';

import React from 'react';
import AppButton from '@/components/ui/AppButton';

/**
 * Standardized reusable Edit / Add Button for section card headers
 */
const EditButton = ({
  onClick,
  disabled = false,
  label = 'Edit Info',
  isAdd = false,
  size = 'xs',
  className = '',
  style = {},
  type = 'button',
  ...props
}) => {
  return (
    <AppButton
      variant="outline-primary"
      size={size}
      onClick={onClick}
      disabled={disabled}
      type={type}
      icon={isAdd ? 'solar:add-circle-broken' : 'solar:pen-2-bold'}
      className={`px-2.5 fw-semibold rounded-2 ${className}`}
      style={{
        height: '30px',
        fontSize: '0.78rem',
        ...style,
      }}
      {...props}
    >
      {label}
    </AppButton>
  );
};

export default EditButton;
