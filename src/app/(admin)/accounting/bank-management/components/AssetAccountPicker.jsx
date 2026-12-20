'use client'

import { useState, useEffect, useRef, useCallback } from 'react';
import { Form, ListGroup, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppButton, IconifyIcon } from '@/core';
import { accountApi } from '../../chart-of-accounts/utils/accountApi';
import { bankApi } from '../utils/bankApi';
import { toArray } from '../utils/helper';

/**
 * Searchable picker for an ASSET (cash/bank) GL account.
 *
 * The backend enforces that a bank account's `tagged_ledger_account` is an ASSET
 * account, so we filter the Chart-of-Accounts search to ASSET accounts. Reuses
 * chart-of-accounts `accountApi.searchAccounts` (scoped by `company_uuid` — the
 * same UUID company id used everywhere else). `onChange` returns the full account.
 *
 * Props:
 *  - includeHeaders: when true, header accounts are selectable too (used to pick
 *    a parent for quick-create). Default false → only postable leaf accounts.
 *  - allowCreate + onRequestCreate: show a "Create new account" CTA.
 */
const AssetAccountPicker = ({
  companyId,
  value,
  label = 'Tagged Ledger (Cash) Account',
  required,
  disabled,
  onChange,
  includeHeaders = false,
  allowCreate = false,
  onRequestCreate,
}) => {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setDebouncedQuery('')
      return undefined
    }
    const t = setTimeout(() => setDebouncedQuery(trimmed), 350)
    return () => clearTimeout(t)
  }, [query])

  const { data: results = [], isFetching: loading } = useQuery({
    queryKey: ['asset-account-picker', companyId, debouncedQuery, includeHeaders],
    queryFn: async () => {
      if (!includeHeaders) {
        const res = await bankApi.getGlAccounts(companyId, debouncedQuery, 1);
        const list = toArray(res?.gl_accounts?.results ?? res?.gl_accounts);
        return list.filter((a) => String(a?.id ?? '') !== '-1');
      }
      const res = await accountApi.searchAccounts(companyId, debouncedQuery);
      return toArray(res).filter((a) => a.account_type === 'ASSET');
    },
    enabled: Boolean(
      companyId && (includeHeaders ? debouncedQuery.length >= 1 : open || debouncedQuery.length >= 1)
    ),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const select = useCallback(
    (acc) => {
      onChange?.(acc) // full account object (id, code, name, account_type, coa_entity_*, …)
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
            <IconifyIcon icon="solar:wallet-money-broken" className="text-primary" />
            <span className="fw-semibold">{value.code}</span>
            {value.name ? ` · ${value.name}` : ''}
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
              placeholder={includeHeaders ? 'Search ASSET account by code or name…' : 'Search ASSET account by code or name…'}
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
                <ListGroup.Item className="text-muted small">No matching ASSET accounts for “{query}”.</ListGroup.Item>
              ) : (
                results.map((a) => (
                  <ListGroup.Item key={a.id} action onClick={() => select(a)} className="py-1">
                    <span className="fw-semibold">{a.code}</span> · {a.name}
                    {a.is_header && <span className="badge bg-light text-muted ms-1">header</span>}
                    {a.full_path && <small className="text-muted d-block">{a.full_path}</small>}
                  </ListGroup.Item>
                ))
              )}
            </ListGroup>
          )}

          {allowCreate && !disabled && (
            <div className="mt-1">
              <AppButton variant="link" size="sm" className="p-0 text-decoration-none" onClick={() => onRequestCreate?.()}>
                <IconifyIcon icon="solar:add-circle-broken" className="" />
                Can&apos;t find it? Create a new cash/ledger account
              </AppButton>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default AssetAccountPicker
