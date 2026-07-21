'use client'

import { useCallback, useMemo } from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { accountApi } from '@/app/(admin)/accounting/chart-of-accounts/utils/accountApi'

/**
 * Server-search, tree-aware picker for a single GL (Chart-of-Accounts) account.
 *
 * Thin wrapper over `UniversalSearchableDropdown` that sources its options from
 * `accountApi.searchAccounts(companyId, q)` (debounced server-side search, so it
 * scales to large charts and works for both mother-COA and entity-COA accounts).
 * By default only postable *leaf* accounts are selectable (headers are hidden),
 * mirroring the proven `bank-management/AssetAccountPicker`.
 *
 * Props:
 *  - companyId                 : UUID company id used to scope the COA search.
 *  - value                     : selected account id (string/number).
 *  - onChange(id)              : called with the selected account id ('' when cleared).
 *  - accountType               : optional filter, e.g. 'ASSET' | 'LIABILITY' | …
 *  - includeHeaders (false)    : allow header accounts to be selectable.
 *  - initialCode / initialName : the saved account's code/name, so a persisted
 *                                value renders in edit mode before the user searches.
 *  - label, required, disabled, placeholder, isInvalid, size.
 */
const AccountPicker = ({
  companyId,
  value,
  onChange,
  accountType = null,
  includeHeaders = false,
  initialCode = null,
  initialName = null,
  label = null,
  required = false,
  disabled = false,
  placeholder = 'Search account by code or name…',
  isInvalid = false,
  size = null,
}) => {
  const buildLabel = (a) => `${a.code ? `${a.code} — ` : ''}${a.name || ''}`.trim()

  const fetchOptions = useCallback(
    async (search) => {
      const q = (search || '').trim()
      if (!companyId || q.length < 1) return { results: [], next: false }
      try {
        const res = await accountApi.searchAccounts(companyId, q)
        const list = Array.isArray(res) ? res : (res?.data ?? res?.results ?? [])
        const results = list
          .filter((a) => a.is_active !== false)
          .filter((a) => (includeHeaders ? true : !a.is_header))
          .filter((a) => (accountType ? a.account_type === accountType : true))
          .map((a) => ({ value: String(a.id), label: buildLabel(a) }))
        return { results, next: false }
      } catch {
        return { results: [], next: false }
      }
    },
    [companyId, accountType, includeHeaders],
  )

  // Show the persisted account in edit mode before the user searches.
  const initialOption = useMemo(() => {
    if (value == null || value === '') return null
    if (!initialCode && !initialName) return null
    return { value: String(value), label: `${initialCode ? `${initialCode} — ` : ''}${initialName || ''}`.trim() }
  }, [value, initialCode, initialName])

  return (
    <UniversalSearchableDropdown
      name="account"
      label={label}
      value={value != null ? String(value) : ''}
      onChange={(e) => onChange?.(e.target.value)}
      fetchOptions={fetchOptions}
      initialOption={initialOption}
      placeholder={placeholder}
      emptyPlaceholder="Type to search accounts…"
      required={required}
      disabled={disabled || !companyId}
      isInvalid={isInvalid}
      size={size}
      showIcon={false}
      serverSearch
    />
  )
}

export default AccountPicker
