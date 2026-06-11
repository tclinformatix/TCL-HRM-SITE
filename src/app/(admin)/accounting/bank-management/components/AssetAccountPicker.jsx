'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Form, ListGroup, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { accountApi } from '../../chart-of-accounts/utils/accountApi'
import { toArray } from '../utils/helper'

/**
 * Searchable picker for an ASSET (cash/bank) GL account.
 *
 * The backend enforces that a bank account's `tagged_ledger_account` is an ASSET
 * account, so we filter the Chart-of-Accounts search to postable ASSET accounts.
 * Reuses chart-of-accounts `accountApi.searchAccounts` (which scopes by
 * `company_uuid` — same UUID company id used everywhere else).
 */
const AssetAccountPicker = ({ companyId, value, label = 'Tagged Ledger (Cash) Account', required, disabled, onChange }) => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)
  const reqId = useRef(0)

  // Close the dropdown on outside click.
  useEffect(() => {
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  // Debounced search → filter to postable ASSET accounts.
  useEffect(() => {
    if (!companyId || query.trim().length < 1) {
      setResults([])
      return
    }
    const id = ++reqId.current
    const t = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await accountApi.searchAccounts(companyId, query.trim())
        const assets = toArray(res).filter((a) => a.account_type === 'ASSET' && !a.is_header)
        if (id === reqId.current) setResults(assets)
      } catch {
        if (id === reqId.current) setResults([])
      } finally {
        if (id === reqId.current) setLoading(false)
      }
    }, 350)
    return () => clearTimeout(t)
  }, [companyId, query])

  const select = useCallback(
    (acc) => {
      onChange?.({ id: acc.id, code: acc.code, name: acc.name })
      setOpen(false)
      setQuery('')
    },
    [onChange],
  )

  return (
    <div className="w-100 position-relative" ref={boxRef}>
      <Form.Label className="mb-1">
        {label} {required && <span className="text-danger">*</span>}
      </Form.Label>

      {value?.id ? (
        <div className="d-flex align-items-center justify-content-between border rounded px-2 py-1 bg-light-subtle" style={{ minHeight: 42 }}>
          <span className="text-truncate">
            <IconifyIcon icon="solar:wallet-money-broken" className="me-1 text-primary" />
            <span className="fw-semibold">{value.code}</span> · {value.name}
          </span>
          {!disabled && (
            <button type="button" className="btn btn-sm btn-link text-danger p-0 ms-2" onClick={() => onChange?.(null)} title="Clear">
              <IconifyIcon icon="solar:close-circle-broken" />
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="position-relative">
            <Form.Control
              type="text"
              placeholder="Search ASSET account by code or name…"
              value={query}
              disabled={disabled || !companyId}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
              style={{ minHeight: 42 }}
            />
            {loading && <Spinner animation="border" size="sm" className="position-absolute" style={{ right: 10, top: 12 }} />}
          </div>

          {open && query.trim().length >= 1 && (
            <ListGroup className="position-absolute w-100 shadow-sm" style={{ zIndex: 1056, maxHeight: 240, overflowY: 'auto' }}>
              {results.length === 0 && !loading ? (
                <ListGroup.Item className="text-muted small">No postable ASSET accounts match “{query}”.</ListGroup.Item>
              ) : (
                results.map((a) => (
                  <ListGroup.Item key={a.id} action onClick={() => select(a)} className="py-1">
                    <span className="fw-semibold">{a.code}</span> · {a.name}
                    {a.full_path && <small className="text-muted d-block">{a.full_path}</small>}
                  </ListGroup.Item>
                ))
              )}
            </ListGroup>
          )}
        </>
      )}
    </div>
  )
}

export default AssetAccountPicker
