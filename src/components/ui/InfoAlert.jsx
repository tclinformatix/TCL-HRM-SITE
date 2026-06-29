import React from 'react';
import { Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * InfoAlert provides a standardized, vertically aligned alert banner
 * for contextual help, instructions, and info callouts.
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Alert body content
 * @param {string} [props.variant='info'] - Bootstrap alert variant ('info', 'warning', 'success', 'danger')
 * @param {string} [props.icon='solar:info-circle-broken'] - Iconify icon string
 * @param {string} [props.className='mb-3'] - Additional custom CSS classes
 * @param {boolean} [props.alignStart=false] - If true, aligns icon to the top start (useful for multi-line/lists)
 */
const InfoAlert = ({ 
  children, 
  variant = 'info', 
  icon = 'solar:info-circle-broken', 
  className = 'mb-3',
  alignStart = false,
}) => {
  const alignClass = alignStart ? 'align-items-start' : 'align-items-center';
  const iconMarginClass = alignStart ? 'mt-1' : '';

  return (
    <Alert variant={variant} className={`${className} d-flex ${alignClass} gap-2`}>
      {icon && (
        <IconifyIcon 
          icon={icon} 
          className={`fs-18 flex-shrink-0 ${iconMarginClass}`} 
        />
      )}
      <div>{children}</div>
    </Alert>
  );
};

export default InfoAlert;
