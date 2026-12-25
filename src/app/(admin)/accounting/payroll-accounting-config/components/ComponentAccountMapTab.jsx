'use client'

import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, Badge, Table } from 'react-bootstrap'
import {
  ActionConfirmModal,
  AppButton,
  GlobalDropdown,
  IconifyIcon,
  showToast,
} from '@/core'
import { payrollComponentMapApi, hrmComponentCatalogueApi } from '../utils/payrollMapApi'

/**
 * ComponentAccountMapTab — send an allowance or deduction to its own GL account.
 *
 * Without a mapping every allowance posts to `allowance_expense_default` and
 * every deduction to `other_deductions_payable_default`. That is a working
 * configuration, not a broken one, so an empty table here says so rather than
 * warning about it: this screen buys a granular chart of accounts.
 *
 * It stops being optional when the kind's catch-all default is unset, because then an
 * unmapped component has nowhere at all to post and the accrual voucher fails on it — after
 * approval, from a background task, as "No GL account for deduction 'Late Deduction'". So
 * that case is called out as a blocker rather than an aside, both here and in the readiness
 * banner above the tabs.
 *
 * Only ALLOWANCE and DEDUCTION are offered even though PayrollComponentKind also
 * has TAX, BONUS and OVERTIME. Those three are sent to ERP as scalar totals with
 * no component id and post to their own dedicated config accounts — the accrual
 * service never looks up a component mapping for them, so rows created against
 * them could never take effect. Offering them would be offering a setting that
 * silently does nothing.
 */

const KINDS = [
  {
    value: 'ALLOWANCE',
    label: 'Allowances',
    icon: 'solar:card-recive-broken',
    fallbackField: 'allowance_expense_default',
    fallbackLabel: 'Allowance expense default',
    nameKey: 'allowance_name',
    fetchCatalogue: hrmComponentCatalogueApi.getAllowanceTypes,
  },
  {
    value: 'DEDUCTION',
    label: 'Deductions',
    icon: 'solar:card-send-broken',
    fallbackField: 'other_deductions_payable_default',
    fallbackLabel: 'Other deductions payable default',
    nameKey: 'deduction_name',
    fetchCatalogue: hrmComponentCatalogueApi.getDeductionTypes,
  },
]

const ComponentAccountMapTab = ({ companyId, hrmCompanyId, accountOptions, config, canUpdate }) => {
  const [kind, setKind] = useState('ALLOWANCE')
  const [draft, setDraft] = useState({})
  const [saving, setSaving] = useState(false)
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false)

  const activeKind = KINDS.find((k) => k.value === kind)

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['payroll-component-map', companyId, hrmCompanyId, kind],
    queryFn: async () => {
      const [catalogueRows, mappingRows] = await Promise.all([
        // Without an HRM company id there is nothing to map *from*; the existing
        // mappings still render so nothing already configured disappears.
        hrmCompanyId ? activeKind.fetchCatalogue(hrmCompanyId).catch(() => []) : Promise.resolve([]),
        payrollComponentMapApi.getMappings(companyId, kind).catch(() => []),
      ])
      const list = Array.isArray(catalogueRows)
        ? catalogueRows
        : catalogueRows?.results || []
      return {
        catalogue: list,
        mappings: Array.isArray(mappingRows) ? mappingRows : [],
      }
    },
    enabled: Boolean(companyId),
  })

  useEffect(() => {
    if (queryError) {
      showToast(queryError.message || 'Failed to load component mappings.', 'danger')
    }
  }, [queryError])

  const catalogue = useMemo(() => data?.catalogue || [], [data])
  const mappings = useMemo(() => data?.mappings || [], [data])

  const mappingByRef = useMemo(() => {
    const map = {}
    mappings.filter((row) => row.is_active).forEach((row) => {
      map[String(row.component_ref_id)] = row
    })
    return map
  }, [mappings])

  /**
   * One row per catalogue entry, plus any active mapping whose component is no
   * longer in the catalogue — a deleted allowance still posting somewhere is
   * exactly the thing an admin needs to see in order to clear it.
   */
  const rows = useMemo(() => {
    const seen = new Set()
    const fromCatalogue = catalogue.map((item) => {
      const ref = String(item.id)
      seen.add(ref)
      return {
        ref,
        label: item[activeKind.nameKey] || item.name || `Component ${ref}`,
        mapping: mappingByRef[ref] || null,
        orphaned: false,
      }
    })
    const orphans = Object.values(mappingByRef)
      .filter((row) => !seen.has(String(row.component_ref_id)))
      .map((row) => ({
        ref: String(row.component_ref_id),
        label: row.component_label || `Component ${row.component_ref_id}`,
        mapping: row,
        orphaned: true,
      }))
    return [...fromCatalogue, ...orphans]
  }, [catalogue, mappingByRef, activeKind])

  const fallbackAccountId = config?.[activeKind.fallbackField]
  const fallbackAccount = accountOptions.find(
    (option) => String(option.value) === String(fallbackAccountId),
  )

  const currentValue = (row) => {
    if (Object.prototype.hasOwnProperty.call(draft, row.ref)) return draft[row.ref]
    return row.mapping?.account ? String(row.mapping.account) : ''
  }

  const dirtyRefs = Object.keys(draft).filter((ref) => {
    const row = rows.find((r) => r.ref === ref)
    const original = row?.mapping?.account ? String(row.mapping.account) : ''
    return draft[ref] !== original
  })

  const save = async () => {
    // Rows cleared back to the default are a deactivation, not a mapping to
    // "no account" — the API has no such thing, and sending a null account
    // would be rejected.
    const toUpsert = []
    const toDeactivate = []

    dirtyRefs.forEach((ref) => {
      const row = rows.find((r) => r.ref === ref)
      const value = draft[ref]
      if (!value) {
        if (row?.mapping?.id) toDeactivate.push(row.mapping.id)
        return
      }
      toUpsert.push({
        component_kind: kind,
        component_ref_id: ref,
        component_label: row?.label || '',
        account: value,
        is_active: true,
      })
    })

    setSaving(true)
    try {
      if (toUpsert.length) await payrollComponentMapApi.bulkSet(companyId, toUpsert)
      for (const id of toDeactivate) {
        await payrollComponentMapApi.deactivate(id)
      }
      showToast(
        `${toUpsert.length + toDeactivate.length} component mapping`
        + `${toUpsert.length + toDeactivate.length === 1 ? '' : 's'} saved.`,
        'success',
      )
      setDraft({})
      await refetch()
    } catch (err) {
      showToast(err.message || 'Failed to save the component mappings.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const confirmSave = () => setConfirmSaveOpen(true)

  const handleConfirmSave = async () => {
    setConfirmSaveOpen(false)
    await save()
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h6 className="fw-bold mb-0">Component Accounts</h6>
          <span className="text-muted fs-12">
            Post an individual allowance or deduction to its own GL account instead of the
            catch-all default.
          </span>
        </div>
        <div className="d-flex align-items-center gap-2">
          <div style={{ minWidth: '150px' }}>
            <GlobalDropdown
              options={KINDS}
              value={kind}
              onChange={(val) => {
                if (val) {
                  setKind(val)
                  setDraft({})
                }
              }}
              showLabel={false}
              isClearable={false}
              searchable={false}
              size="sm"
            />
          </div>
          {canUpdate && (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:diskette-broken"
              loading={saving}
              disabled={dirtyRefs.length === 0}
              onClick={confirmSave}>
              Save Changes
            </AppButton>
          )}
        </div>
      </div>

      {/* With a catch-all set, this is the point that stops the screen reading as a list of
          misconfigurations. Without one, it is the opposite — every unmapped row below is a
          voucher failure waiting to happen — so the alert changes weight rather than sitting
          there in grey saying "optional". */}
      {fallbackAccountId ? (
        <Alert variant="light" className="border fs-12 d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-16 flex-shrink-0 mt-1" />
          <div>
            Mapping is optional. Anything left unmapped posts to{' '}
            <span className="fw-semibold">
              {fallbackAccount ? fallbackAccount.label : activeKind.fallbackLabel}
            </span>
            . Changes apply to payroll posted from now on; vouchers already in the ledger are
            untouched.
          </div>
        </Alert>
      ) : (
        <Alert variant="warning" className="fs-12 d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0 mt-1" />
          <div>
            <span className="fw-semibold">
              {activeKind.fallbackLabel} is not set for this company
            </span>{' '}
            (Accounts tab), so mapping is <span className="fw-semibold">not</span> optional
            here: any {activeKind.label.toLowerCase().replace(/s$/, '')} left unmapped below
            has nowhere to post, and the accrual voucher will fail on it after the run is
            approved. Either map every row, or set the catch-all default.
          </div>
        </Alert>
      )}

      {!hrmCompanyId && (
        <Alert variant="warning" className="fs-12 d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0 mt-1" />
          This company has no HRM reference on its ERP record, so its allowance and deduction
          catalogue cannot be listed. Any mappings already saved are still shown below.
        </Alert>
      )}

      {loading ? (
        <div className="text-center py-5 text-muted">
          <span className="spinner-border spinner-border-sm me-2" /> Loading components…
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center py-5 text-muted fs-13">
          <IconifyIcon
            icon="solar:checklist-minimalistic-broken"
            className="fs-32 d-block mx-auto mb-2"
          />
          This company has no {activeKind.label.toLowerCase()} defined in HRM, so there is nothing
          to map. Everything posts to the default account.
        </div>
      ) : (
        <div className="border rounded overflow-hidden">
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle fs-13">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '56px' }}>#</th>
                  <th>Component</th>
                  <th style={{ minWidth: '320px' }}>GL Account</th>
                  <th style={{ width: '140px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const value = currentValue(row)
                  const changed = dirtyRefs.includes(row.ref)
                  return (
                    <tr key={`${kind}-${row.ref}`}>
                      <td className="text-muted">{index + 1}</td>
                      <td className="fw-medium">
                        {row.label}
                        {row.orphaned && (
                          <Badge bg="warning-subtle" className="text-warning fs-10 ms-2">
                            No longer in HRM
                          </Badge>
                        )}
                        <small className="d-block text-muted font-monospace fs-11">
                          ref {row.ref}
                        </small>
                      </td>
                      <td>
                        <GlobalDropdown
                          options={accountOptions}
                          value={value || null}
                          disabled={!canUpdate}
                          onChange={(val) =>
                            setDraft({ ...draft, [row.ref]: val ?? '' })}
                          placeholder={fallbackAccount
                            ? `Default — ${fallbackAccount.label}`
                            : 'Default account'}
                          showLabel={false}
                          isClearable
                          size="sm"
                        />
                      </td>
                      <td>
                        {changed ? (
                          <Badge bg="info-subtle" className="text-info fs-11">Unsaved</Badge>
                        ) : value ? (
                          <Badge bg="success-subtle" className="text-success fs-11">Mapped</Badge>
                        ) : (
                          <span className="text-muted fs-12">Default</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </div>
        </div>
      )}

      <ActionConfirmModal
        show={confirmSaveOpen}
        onHide={() => setConfirmSaveOpen(false)}
        onConfirm={handleConfirmSave}
        actionName="Save Mappings"
        variant="primary"
        submitting={saving}
        irreversible={false}
        message={`Apply ${dirtyRefs.length} change${dirtyRefs.length === 1 ? '' : 's'} to how ${activeKind.label.toLowerCase()} post to the ledger? This affects payroll runs posted from now on; vouchers already posted are not changed.`}
      />
    </>
  )
}

export default ComponentAccountMapTab
