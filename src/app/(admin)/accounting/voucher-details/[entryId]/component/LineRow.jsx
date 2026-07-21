import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { Form, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmt, toOpt } from '../../../voucher-management/utils/helper'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { voucherLineApi } from '../../../voucher-management/utils/voucherApi'

/**
 * Single table row — three display modes:
 *   "read" → read-only with Edit / Delete buttons
 *   "edit" → inline form pre-filled from current line values
 *   "new"  → blank inline form pinned to the bottom of the table
 *
 * Enter key submits in edit/new mode (Shift+Enter on textarea inserts a newline).
 */

export const VoucherLineDropdown = ({
  compId,
  coaEntityId = null,
  type, // 'account' or 'cost_center'
  value,
  onChange,
  placeholder,
  name,
  required,
  initialLabel = '',
}) => {
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [labelCache, setLabelCache] = useState({})
  const searchTimeoutRef = useRef(null)

  useEffect(() => {
    if (value && initialLabel) {
      setLabelCache((prev) => ({
        ...prev,
        [value]: initialLabel,
      }))
    }
  }, [value, initialLabel])

  const mergedOptions = useMemo(() => {
    const hasValue = value !== undefined && value !== null && value !== ''
    if (hasValue && !options.some((opt) => String(opt.value) === String(value))) {
      const cachedLabel = labelCache[value] || initialLabel || `ID: ${value}`
      return [{ value, label: cachedLabel }, ...options]
    }
    return options
  }, [value, initialLabel, options, labelCache])

  const performSearch = useCallback(
    async (query) => {
      if (!compId) return
      setLoading(true)
      try {
        const params = {}

        if (coaEntityId != null) {
          params.coa_entity_id = coaEntityId
        }

        if (type === 'account') {
          params.account_search = query
        } else {
          params.cost_center_search = query
        }

        const data = await voucherLineApi.getUtils(compId, params)
        if (type === 'account' && data?.accounts) {
          const fetchedOpts = toOpt(
            data.accounts,
            (a) => a.id,
            (a) => a.name,
          )
          setOptions(fetchedOpts)
          setLabelCache((prev) => {
            const next = { ...prev }
            fetchedOpts.forEach((opt) => {
              next[opt.value] = opt.label
            })
            return next
          })
        } else if (type === 'cost_center' && data?.cost_centers) {
          const fetchedOpts = toOpt(
            data.cost_centers,
            (c) => c.id,
            (c) => c.cost_center_name,
          )
          setOptions(fetchedOpts)
          setLabelCache((prev) => {
            const next = { ...prev }
            fetchedOpts.forEach((opt) => {
              next[opt.value] = opt.label
            })
            return next
          })
        }
      } catch (err) {
        console.error('Failed to search lookup:', err)
      } finally {
        setLoading(false)
      }
    },
    [compId, type, coaEntityId],
  )

  const handleSearchTermChange = (term) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (!term.trim()) {
      setOptions([])
      return
    }

    searchTimeoutRef.current = setTimeout(() => {
      performSearch(term)
    }, 400) // 400ms debounce
  }

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [])

  return (
    <UniversalSearchableDropdown
      options={mergedOptions}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      name={name}
      showIcon={false}
      required={required}
      onSearchChange={handleSearchTermChange}
      loading={loading}
      emptyPlaceholder={type === 'account' ? 'Type to search accounts...' : 'Type to search cost centers...'}
    />
  )
}

/**
 * Optional sub-ledger / party picker for a journal line. Fetches up to 200 active
 * subsidiary entities for the company once and filters locally. Tagging is optional at
 * the UI level; REQUIRED-policy accounts are enforced by the backend at posting time.
 */
export const SubsidiaryDropdown = ({ compId, value, onChange, initialLabel = '' }) => {
  const [options, setOptions] = useState([])

  useEffect(() => {
    let active = true
    if (!compId) return
    ;(async () => {
      try {
        const data = await voucherLineApi.getSubsidiaries(compId)
        const list = Array.isArray(data) ? data : data?.results || data?.entities || []
        if (!active) return
        setOptions(
          toOpt(
            list,
            (e) => e.id,
            (e) => `${e.display_name || e.name || e.code}${e.code ? ` (${e.code})` : ''}`,
          ),
        )
      } catch (err) {
        console.error('Failed to load subsidiary entities:', err)
      }
    })()
    return () => {
      active = false
    }
  }, [compId])

  const mergedOptions = useMemo(() => {
    const hasValue = value !== undefined && value !== null && value !== ''
    if (hasValue && !options.some((opt) => String(opt.value) === String(value))) {
      return [{ value, label: initialLabel || `ID: ${value}` }, ...options]
    }
    return options
  }, [value, initialLabel, options])

  return (
    <UniversalSearchableDropdown
      options={mergedOptions}
      value={value || ''}
      onChange={onChange}
      placeholder="— Party (optional)"
      name="subsidiary_entity"
      showIcon={false}
      emptyPlaceholder="No sub-ledger parties"
    />
  )
}

const isLineValid = (d) => !!d.account && !!d.cost_center

// Reusable props for small square icon-only buttons
const ICON_BTN = { style: { width: 30, height: 30, padding: 0 }, className: 'd-inline-flex align-items-center justify-content-center' }

const LineRow = ({
  mode = 'read',

  // ── read mode ──────────────────────────────────────────────────────────
  entryStatus,
  line,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = true,
  showActionCell,
  isSaving = false, // shows spinner on Edit button while save is in-flight
  isDeleting = false, // shows spinner on Delete button while delete is in-flight

  // ── edit / new mode ────────────────────────────────────────────────────
  formData,
  onChange,
  onSubmit,
  onCancel,
  actionLoading = false, // disables / shows spinner on the submit button
  compId = null,
  coaEntityId = null,
  serialNo = '',
}) => {
  // ── Read mode ─────────────────────────────────────────────────────────
  if (mode === 'read') {
    const busy = isSaving || isDeleting
    const shouldShowActionCell = typeof showActionCell === 'boolean' ? showActionCell : canEdit || canDelete
    return (
      <tr>
        <td className="text-muted text-center small" style={{ width: 36 }}>{serialNo}</td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <div className="fw-medium">{line.account_name}</div>
          <code className="text-primary small">Code: {line.account_code}</code>
        </td>
        <td>
          <span className="text-muted small">{line.cost_center_name || '—'}</span>
        </td>
        <td style={{ whiteSpace: 'nowrap' }}>
          {line.subsidiary_name ? (
            <>
              <div className="fw-medium small">{line.subsidiary_name}</div>
              {line.subsidiary_code && <code className="text-info small">{line.subsidiary_code}</code>}
            </>
          ) : (
            <span className="text-muted small">—</span>
          )}
        </td>
        <td style={{ minWidth: 200, width: '40%' }}>
          <span className="text-muted small">{line.description || '—'}</span>
        </td>
        <td className="text-end text-success fw-medium" style={{ whiteSpace: 'nowrap', width: 90 }}>
          {fmt(line.debit)}
        </td>
        <td className="text-end text-danger  fw-medium" style={{ whiteSpace: 'nowrap', width: 90 }}>
          {fmt(line.credit)}
        </td>
        {shouldShowActionCell && (
          <td style={{ width: 72 }}>
            <div className="d-flex gap-1 justify-content-center">
              {canEdit && (
                <Button
                  variant="soft-warning"
                  size="sm"
                  title="Edit"
                  onClick={() => onEdit(line)}
                  disabled={entryStatus !== 'DRAFT' || busy}
                  {...ICON_BTN}>
                  {isSaving ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />}
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="soft-danger"
                  size="sm"
                  title="Delete"
                  onClick={() => onDelete(line)}
                  disabled={entryStatus !== 'DRAFT' || busy}
                  {...ICON_BTN}>
                  {isDeleting ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                  )}
                </Button>
              )}
            </div>
          </td>
        )}
      </tr>
    )
  }

  // ── Shared form (edit + new) ──────────────────────────────────────────
  const isNew = mode === 'new'
  const isValid = isLineValid(formData)

  // Submit on Enter — called from every field's onKeyDown
  const onEnter = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (isValid && !actionLoading) onSubmit()
    }
  }

  const selectField = (field, type, placeholder) => {
    const initialLabel = mode === 'edit' && line ? (type === 'account' ? line.account_name : line.cost_center_name) : ''
    return (
      <VoucherLineDropdown
        compId={compId}
        coaEntityId={coaEntityId}
        type={type}
        value={formData[field] ?? ''}
        onChange={(e) => onChange(field, e.target.value || '')}
        placeholder={placeholder}
        name={field}
        required
        initialLabel={initialLabel}
      />
    )
  }

  return (
    <tr className={isNew ? 'table-light' : 'table-warning'}>
      <td className="text-muted text-center align-middle small" style={{ width: 36, padding: '6px 8px' }}>{serialNo}</td>
      <td style={{ minWidth: 180, padding: '6px 8px' }}>{selectField('account', 'account', '-- Account')}</td>
      <td style={{ minWidth: 160, padding: '6px 8px' }}>{selectField('cost_center', 'cost_center', '-- Cost Center')}</td>
      <td style={{ minWidth: 160, padding: '6px 8px' }}>
        <SubsidiaryDropdown
          compId={compId}
          value={formData.subsidiary_entity ?? ''}
          onChange={(e) => onChange('subsidiary_entity', e.target.value || '')}
          initialLabel={mode === 'edit' && line ? line.subsidiary_name : ''}
        />
      </td>
      <td style={{ width: '35%', padding: '6px 8px' }}>
        <Form.Control
          size="sm"
          value={formData.description}
          onChange={(e) => onChange('description', e.target.value)}
          onKeyDown={onEnter}
          placeholder="Description"
        />
      </td>

      {['debit', 'credit'].map((field) => (
        <td key={field} style={{ width: 100, padding: '4px 6px' }}>
          <Form.Control
            size="sm"
            type="number"
            min="0"
            step="0.01"
            value={formData[field]}
            onChange={(e) => onChange(field, e.target.value || '0')}
            onKeyDown={onEnter}
            onWheel={(e) => e.preventDefault()}
            className="text-end"
          />
        </td>
      ))}

      <td className="text-center" style={{ width: 90, padding: '4px 6px' }}>
        {actionLoading ? (
          <Spinner animation="border" variant="primary" size="sm" />
        ) : (
          <div className="d-flex gap-1 justify-content-center">
            <Button
              variant={isNew ? 'soft-success' : 'soft-primary'}
              size="sm"
              onClick={onSubmit}
              disabled={!isValid || actionLoading}
              title={isNew ? 'Add Line' : 'Save Changes'}
              {...ICON_BTN}>
              <IconifyIcon icon={isNew ? 'material-symbols:add-2' : 'solar:check-circle-broken'} className="fs-16" />
            </Button>
            {!isNew && (
              <Button variant="soft-secondary" size="sm" onClick={onCancel} title="Cancel" {...ICON_BTN}>
                <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
              </Button>
            )}
          </div>
        )}
      </td>
    </tr>
  )
}

export default LineRow
