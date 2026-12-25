'use client'

import React, { useEffect, useRef, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const TableSearch = React.forwardRef(({
  value,
  onChange,
  placeholder = 'Search...',
  disabled = false,
  width = 320,
  height,
  bgClass = 'bg-light', // Kept for interface compatibility
  className = '',
  size = 'md',
  type = 'search',
  debounceMs = 400,
  style,
  ...props
}, ref) => {
  const isSm = size === 'sm';
  const isLg = size === 'lg';

  const resolvedHeight = height !== undefined
    ? (typeof height === 'number' ? `${height}px` : height)
    : (isSm ? '32px' : isLg ? '44px' : '38px');

  const resolvedPadding = isSm ? '0 10px' : isLg ? '0 14px' : '0 12px';

  const externalValue = value ?? '';
  const [inputValue, setInputValue] = useState(externalValue);
  const timerRef = useRef(null);
  const lastEmittedRef = useRef(externalValue);

  const clearPendingTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    // Only sync when parent value changes externally (e.g. Reset button, URL back/forward)
    // rather than echoing back our own debounced emission.
    if (externalValue !== lastEmittedRef.current) {
      clearPendingTimer();
      lastEmittedRef.current = externalValue;
      setInputValue(externalValue);
    }
  }, [externalValue]);

  useEffect(() => clearPendingTimer, []);

  const emitImmediate = (nextVal) => {
    clearPendingTimer();
    lastEmittedRef.current = nextVal;
    onChange?.(nextVal);
  };

  const handleInputChange = (e) => {
    const nextVal = e.target.value;
    setInputValue(nextVal);

    if (!debounceMs || debounceMs <= 0) {
      emitImmediate(nextVal);
      return;
    }

    clearPendingTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      lastEmittedRef.current = nextVal;
      onChange?.(nextVal);
    }, debounceMs);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      emitImmediate(inputValue);
    }
  };

  return (
    <div
      ref={ref}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        maxWidth: '100%',
        height: resolvedHeight,
        minHeight: resolvedHeight,
        padding: resolvedPadding,
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        ...style,
      }}
      className={`table-search-box ${isSm ? 'table-search-box-sm' : isLg ? 'table-search-box-lg' : ''} ${className}`}
      {...props}
    >
      <IconifyIcon
        icon="solar:magnifer-linear"
        className="table-search-icon text-muted"
        style={{
          fontSize: isSm ? '15px' : isLg ? '18px' : '16px',
          marginRight: isSm ? '6px' : '8px',
          flexShrink: 0,
        }}
      />
      <input
        type={type}
        className="table-search-input"
        placeholder={placeholder}
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        style={{
          height: '100%',
          lineHeight: 1,
          boxSizing: 'border-box',
          fontSize: isSm ? '11.5px' : isLg ? '14px' : undefined,
        }}
      />
      {inputValue && (
        <button
          type="button"
          className="table-search-clear"
          onClick={() => {
            setInputValue('');
            emitImmediate('');
          }}
          aria-label="Clear search"
        >
          <IconifyIcon icon="solar:close-circle-bold-duotone" className={isSm ? 'fs-14' : 'fs-16'} />
        </button>
      )}
    </div>
  )
})

TableSearch.displayName = 'TableSearch'

export default TableSearch
