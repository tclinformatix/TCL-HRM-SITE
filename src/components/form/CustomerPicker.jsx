'use client'

import { useEffect, useState } from 'react'
import { Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { erpGet } from '@/utils/erpHttp'

/**
 * Active customers of one company, for any form that names a client (projects, contracts,
 * sales documents). `onChange(id, customer)` passes the picked row so callers can default
 * other fields (client name, payment term, tax code) from it.
 *
 * A user without the customers permission sees an empty picker rather than an error.
 */
const CustomerPicker = ({ companyId, value, onChange, label = 'Customer', placeholder = 'Select customer', params, disabled, required }) => {
  const [rows, setRows] = useState([])
  const paramsKey = JSON.stringify(params || {})

  useEffect(() => {
    if (!companyId) {
      setRows([])
      return
    }
    erpGet('customer-management/customers/dropdown/', { company: companyId, ...JSON.parse(paramsKey) })
      .then((res) => setRows(res?.data || []))
      .catch(() => setRows([]))
  }, [companyId, paramsKey])

  return (
    <Form.Group>
      {label && (
        <Form.Label className="fw-medium text-dark">
          {label} {required && <span className="text-danger">*</span>}
        </Form.Label>
      )}
      <UniversalSearchableDropdown
        options={rows.map((c) => ({ value: c.id, label: `${c.customer_name} (${c.customer_code})` }))}
        value={value ? String(value) : ''}
        onChange={(e) => onChange(e.target.value, rows.find((c) => c.id === e.target.value) || null)}
        placeholder={!companyId ? 'Select company first' : placeholder}
        showIcon={false}
        disabled={disabled || !companyId}
      />
    </Form.Group>
  )
}

export default CustomerPicker
