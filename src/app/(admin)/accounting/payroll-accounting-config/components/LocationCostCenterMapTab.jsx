'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Form, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useActionConfirm from '@/hooks/useActionConfirm'
import { showToast } from '@/utils/toast'
import { payrollLocationMapApi } from '../utils/payrollMapApi'

/**
 * LocationCostCenterMapTab — pin a working location to a particular cost centre.
 *
 * Every payroll expense line needs a cost centre, and the dimension chosen is the
 * employee's working location. A location with exactly one active cost centre
 * resolves on its own; one with several is auto-resolved to the first by id
 * rather than blocking the run, because the payroll data cannot say which is
 * meant — an employee record carries a location, not a cost centre.
 *
 * So this screen is for one job: overriding that automatic pick where a specific
 * centre should be charged. The advisory list at the top is the actionable part —
 * it is exactly the set of locations where the pick is currently arbitrary.
 */
const LocationCostCenterMapTab = ({ companyId, locations, costCentreOptions, canUpdate }) => {
  const [mappings, setMappings] = useState([])
  const [ambiguous, setAmbiguous] = useState([])
  const [draft, setDraft] = useState({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const [mappingRows, ambiguousRows] = await Promise.all([
        payrollLocationMapApi.getMappings(companyId).catch(() => []),
        payrollLocationMapApi.getMultiCostCentreLocations(companyId).catch(() => []),
      ])
      setMappings(Array.isArray(mappingRows) ? mappingRows : [])
      setAmbiguous(Array.isArray(ambiguousRows) ? ambiguousRows : [])
      setDraft({})
    } catch (err) {
      showToast(err.message || 'Failed to load location mappings.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const mappingByLocation = useMemo(() => {
    const map = {}
    mappings.filter((row) => row.is_active).forEach((row) => {
      map[String(row.location_reference_id)] = row
    })
    return map
  }, [mappings])

  const ambiguousByLocation = useMemo(() => {
    const map = {}
    ambiguous.forEach((row) => { map[String(row.location_reference_id)] = row })
    return map
  }, [ambiguous])

  const rows = useMemo(() => (locations || []).map((location) => ({
    ref: String(location.reference_id),
    label: location.location_name || location.reference_id,
    centreCount: location.cost_center_count ?? 0,
    mapping: mappingByLocation[String(location.reference_id)] || null,
    ambiguity: ambiguousByLocation[String(location.reference_id)] || null,
  })), [locations, mappingByLocation, ambiguousByLocation])

  const currentValue = (row) => {
    if (Object.prototype.hasOwnProperty.call(draft, row.ref)) return draft[row.ref]
    return row.mapping?.cost_center ? String(row.mapping.cost_center) : ''
  }

  const dirtyRefs = Object.keys(draft).filter((ref) => {
    const row = rows.find((r) => r.ref === ref)
    const original = row?.mapping?.cost_center ? String(row.mapping.cost_center) : ''
    return draft[ref] !== original
  })

  const save = async () => {
    setSaving(true)
    try {
      for (const ref of dirtyRefs) {
        const row = rows.find((r) => r.ref === ref)
        const value = draft[ref]

        if (!value) {
          // Cleared means "go back to automatic resolution", which is what
          // deactivating the row does — there is no cost-centre-less mapping.
          if (row?.mapping?.id) await payrollLocationMapApi.deactivate(row.mapping.id)
          continue
        }

        if (row?.mapping?.id) {
          await payrollLocationMapApi.update(row.mapping.id, {
            location_label: row.label, cost_center: value, is_active: true,
          })
        } else {
          await payrollLocationMapApi.create({
            company: companyId,
            location_reference_id: ref,
            location_label: row?.label || '',
            cost_center: value,
            is_active: true,
          })
        }
      }
      showToast(
        `${dirtyRefs.length} location${dirtyRefs.length === 1 ? '' : 's'} updated.`, 'success',
      )
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to save the location mappings.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const confirmSave = () => {
    triggerConfirm({
      actionName: 'Save Pinning',
      variant: 'primary',
      message: `Apply ${dirtyRefs.length} change${dirtyRefs.length === 1 ? '' : 's'} to which cost `
        + 'centre each location charges? This affects payroll posted from now on; vouchers '
        + 'already in the ledger are not changed.',
      onConfirm: save,
    })
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h6 className="fw-bold mb-0">Location Cost Centres</h6>
          <span className="text-muted fs-12">
            Charge a working location&rsquo;s payroll to a particular cost centre instead of the
            one resolved automatically.
          </span>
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

      {/* Advisory, not a warning: these post fine as they are. */}
      {ambiguous.length > 0 ? (
        <Alert variant="info" className="fs-12">
          <div className="d-flex align-items-start gap-2">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-16 flex-shrink-0 mt-1" />
            <div>
              <div className="fw-semibold mb-1">
                {ambiguous.length} location{ambiguous.length === 1 ? ' has' : 's have'} more than
                one cost centre and no pin.
              </div>
              These post fine — payroll charges the first centre by id, which stays stable across
              months. Pin one below only if a specific centre should be charged instead.
              <ul className="mb-0 mt-2 ps-3">
                {ambiguous.map((row) => (
                  <li key={row.location_reference_id}>
                    <span className="fw-semibold">{row.location_name}</span> — currently charging{' '}
                    <span className="font-monospace">{row.currently_charged?.cost_center_name}</span>
                    {row.candidate_cost_centers?.length > 1 && (
                      <span className="text-muted">
                        {' '}of {row.candidate_cost_centers.length} options
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Alert>
      ) : (
        <Alert variant="light" className="border fs-12 d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:check-circle-broken" className="fs-16 flex-shrink-0 mt-1" />
          No location has an ambiguous cost centre. Pinning is only needed when a location carries
          several and the automatic pick is the wrong one.
        </Alert>
      )}

      {loading ? (
        <div className="text-center py-5 text-muted">
          <span className="spinner-border spinner-border-sm me-2" /> Loading locations…
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center py-5 text-muted fs-13">
          <IconifyIcon icon="solar:map-point-broken" className="fs-32 d-block mx-auto mb-2" />
          This company has no active working locations to map.
        </div>
      ) : (
        <div className="border rounded overflow-hidden">
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle fs-13">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '56px' }}>#</th>
                  <th>Location</th>
                  <th style={{ width: '150px' }} className="text-center">Cost Centres</th>
                  <th style={{ minWidth: '280px' }}>Pinned Cost Centre</th>
                  <th style={{ width: '130px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const value = currentValue(row)
                  const changed = dirtyRefs.includes(row.ref)
                  return (
                    <tr key={row.ref}>
                      <td className="text-muted">{index + 1}</td>
                      <td className="fw-medium">
                        {row.label}
                        <small className="d-block text-muted font-monospace fs-11">
                          ref {row.ref}
                        </small>
                      </td>
                      <td className="text-center">
                        <Badge
                          bg={row.centreCount === 0 ? 'danger-subtle' : row.centreCount > 1 ? 'info-subtle' : 'secondary-subtle'}
                          className={row.centreCount === 0 ? 'text-danger fs-11' : row.centreCount > 1 ? 'text-info fs-11' : 'text-secondary fs-11'}>
                          {row.centreCount}
                        </Badge>
                      </td>
                      <td>
                        <Form.Select
                          size="sm"
                          value={value}
                          disabled={!canUpdate}
                          onChange={(event) =>
                            setDraft({ ...draft, [row.ref]: event.target.value })}>
                          <option value="">
                            {row.ambiguity
                              ? `Automatic — ${row.ambiguity.currently_charged?.cost_center_name}`
                              : 'Automatic'}
                          </option>
                          {costCentreOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </Form.Select>
                      </td>
                      <td>
                        {changed ? (
                          <Badge bg="info-subtle" className="text-info fs-11">Unsaved</Badge>
                        ) : value ? (
                          <Badge bg="success-subtle" className="text-success fs-11">Pinned</Badge>
                        ) : (
                          <span className="text-muted fs-12">Automatic</span>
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

      <ActionConfirmModal {...confirmModalProps} irreversible={false} />
    </>
  )
}

export default LocationCostCenterMapTab
