'use client'

import { useEffect, useState } from 'react'
import { Alert, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { overheadTrueUpApi } from './productionApi'
import { ABSORPTION_KINDS, labelOf } from './productionHelpers'
import TrueUpLinesTable from './TrueUpLinesTable'

/** Pick an open period, see what the true-up would hold, then create it as a draft. */
const TrueUpModal = ({ show, onHide, company, onSaved }) => {
  const [periods, setPeriods] = useState([])
  const [period, setPeriod] = useState('')
  const [remarks, setRemarks] = useState('')
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show || !company) return
    setPeriod(''); setRemarks(''); setPreview(null)
    overheadTrueUpApi.periods(company)
      .then((res) => setPeriods(res?.data?.periods || []))
      .catch((err) => showToast(err.message || 'Failed to load periods', 'danger'))
  }, [show, company])

  useEffect(() => {
    if (!period) return setPreview(null)
    setLoading(true)
    overheadTrueUpApi.preview(company, period)
      .then((res) => setPreview(res?.data || null))
      .catch((err) => { setPreview(null); showToast(err.message || 'Failed to compute the true-up', 'danger') })
      .finally(() => setLoading(false))
  }, [company, period])

  const chosen = periods.find((p) => String(p.id) === String(period))

  const handleSubmit = async () => {
    if (!period) return showToast('Choose the period.', 'warning')
    setSubmitting(true)
    try {
      const res = await overheadTrueUpApi.create({ company, period, remarks })
      showToast(res?.message || 'Created', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Create failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal show={show} onHide={onHide} title="New Overhead True-up" size="xl" onSubmit={handleSubmit}
      submitLabel="Create Draft" submitting={submitting} submitDisabled={!period || Boolean(chosen?.run_no)}>
      <Row className="g-3">
        <Section title="Period" icon="solar:calendar-broken" />
        <Field label="Fiscal Period" required md={6} hint={chosen?.run_no ? `Already trued-up in ${chosen.run_no}.` : chosen ? `${chosen.start_date} → ${chosen.end_date}` : 'Open periods only.'}>
          <UniversalSearchableDropdown options={periods.map((p) => ({ value: String(p.id), label: p.run_no ? `${p.name} (${p.run_no})` : p.name }))}
            value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="Select period" showIcon={false} />
        </Field>
        <Field label="Remarks" md={6}><Form.Control size="sm" value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
        <Section title="What the True-up Would Post" icon="solar:scale-broken" />
        <div className="col-12">
          {loading ? <div className="text-muted fs-13">Computing…</div> : preview ? (
            <>
              {preview.not_configured?.length > 0 && (
                <Alert variant="warning" className="fs-12 py-2">
                  {preview.not_configured.map((k) => labelOf(ABSORPTION_KINDS, k)).join(', ')} absorbed this period but has no spend accounts in
                  Production Configuration, so it is left out.
                </Alert>
              )}
              <TrueUpLinesTable lines={preview.lines} />
              <div className="text-muted fs-12 mt-2">
                A positive gap is under-absorbed (Dr overhead variance / Cr absorbed account); a negative one is over-absorbed.
                Vouchers still awaiting posting are counted and shown separately.
              </div>
            </>
          ) : <div className="text-muted fs-13">Choose a period to see the figures.</div>}
        </div>
      </Row>
    </AppModal>
  )
}

export default TrueUpModal
