'use client'

import React from 'react'
import Button from '@/components/ui/AppButton';
import { InputGroup, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const TableSearch = React.forwardRef(({
  value,
  onChange,
  placeholder = 'Search...',
  disabled = false,
  width = 320,
  bgClass = 'bg-light',
  ...props
}, ref) => {
  return (
    <div style={{ width }} ref={ref} {...props}>
      <InputGroup>
        <InputGroup.Text className={`${bgClass} border-end-0`}>
          <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
        </InputGroup.Text>
        <Form.Control
          className={`border-start-0 ${bgClass}`}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          disabled={disabled}
        />
        {value && (
          <Button variant="outline-secondary" onClick={() => onChange?.('')}>
            <IconifyIcon icon="solar:close-circle-broken" />
          </Button>
        )}
      </InputGroup>
    </div>
  )
})

TableSearch.displayName = 'TableSearch'

export default TableSearch
