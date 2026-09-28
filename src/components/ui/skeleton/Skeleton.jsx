'use client';

import React from 'react';

/**
 * Skeleton Primitive Component
 *
 * @param {object} props
 * @param {'text'|'text-sm'|'text-lg'|'heading'|'circular'|'avatar'|'pill'|'badge'|'button'|'input'|'rectangular'} [props.variant='text']
 * @param {string|number} [props.width] - e.g. '100%', 120, '60%'
 * @param {string|number} [props.height] - e.g. 16, 36, '2rem'
 * @param {string|number} [props.rounded] - e.g. 'pill', 'circle', 6, '8px'
 * @param {'wave'|'pulse'|'none'} [props.animation='wave']
 * @param {number} [props.count=1] - Renders multiple skeleton lines if count > 1
 * @param {string} [props.className='']
 * @param {object} [props.style={}]
 */
export const Skeleton = ({
  variant = 'text',
  width,
  height,
  rounded,
  animation = 'wave',
  count = 1,
  className = '',
  style = {},
  ...props
}) => {
  const getVariantClass = () => {
    switch (variant) {
      case 'circular':
      case 'avatar':
        return 'skeleton-avatar';
      case 'pill':
      case 'badge':
        return 'skeleton-pill';
      case 'button':
        return 'skeleton-button';
      case 'input':
        return 'skeleton-input';
      case 'heading':
        return 'skeleton-heading';
      case 'text-sm':
        return 'skeleton-text-sm';
      case 'text-lg':
        return 'skeleton-text-lg';
      case 'rectangular':
      case 'card':
        return 'skeleton-card';
      case 'text':
      default:
        return 'skeleton-text';
    }
  };

  const getAnimationClass = () => {
    if (animation === 'pulse') return 'skeleton-pulse';
    if (animation === 'none') return 'skeleton-none';
    return ''; // default shimmer wave
  };

  const parseDimension = (dim) => {
    if (dim == null) return undefined;
    return typeof dim === 'number' ? `${dim}px` : dim;
  };

  const baseStyle = {
    ...(width != null ? { width: parseDimension(width) } : {}),
    ...(height != null ? { height: parseDimension(height) } : {}),
    ...(rounded != null ? { borderRadius: typeof rounded === 'number' ? `${rounded}px` : rounded } : {}),
    ...style,
  };

  if (count > 1) {
    return (
      <div className={`d-flex flex-column gap-2 ${className}`.trim()}>
        {Array.from({ length: count }).map((_, index) => {
          // Stagger width slightly for realistic text appearance on multiple lines
          const itemWidth =
            width || (index === count - 1 && count > 1 ? '70%' : index % 2 === 1 ? '92%' : '100%');
          return (
            <span
              key={index}
              className={`skeleton-shimmer ${getVariantClass()} ${getAnimationClass()}`.trim()}
              style={{ ...baseStyle, width: parseDimension(itemWidth) }}
              {...props}
            />
          );
        })}
      </div>
    );
  }

  return (
    <span
      className={`skeleton-shimmer ${getVariantClass()} ${getAnimationClass()} ${className}`.trim()}
      style={baseStyle}
      {...props}
    />
  );
};

export default Skeleton;
