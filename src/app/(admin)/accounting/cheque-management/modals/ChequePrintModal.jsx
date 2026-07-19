import { useState, useEffect, useMemo } from 'react'
import { Modal, Spinner, Alert, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import ChequePreview from '../components/ChequePreview'
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi'
import { toArray } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

/**
 * Preview + first print of a cheque. Shows the overlay fields positioned on a
 * scaled cheque outline, then prints the real overlay PDF.
 */
const ChequePrintModal = ({ cheque, companyId, onHide, onPrinted, showAlert }) => {
  const [templates, setTemplates] = useState([])
  const [templateId, setTemplateId] = useState('')
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [printing, setPrinting] = useState(false)

  const baseOptions = useOpt(
    templates,
    'id',
    (t) => `${t.name}${t.is_default ? ' (default)' : ''}${t.bank_name ? ` — ${t.bank_name}` : ''}`
  )

  const templateOptions = useMemo(() => {
    return [
      { value: '', label: 'Auto (bank / company default)' },
      ...baseOptions
    ]
  }, [baseOptions])

  useEffect(() => {
    if (!cheque) {
      setPreview(null)
      setTemplates([])
      return
    }

    // The register list serializer omits `company`, so fall back to the
    // company selected in the page (passed down from ChequeTableSection).
    const cid = cheque.company_id || cheque.company || companyId
    if (cid) {
      chequePrintApi.templates.fetch({ company: cid })
        .then((res) => {
          const fetched = toArray(res?.data ?? res?.results ?? res)
          setTemplates(fetched)
          const def = fetched.find((t) => t.is_default) || fetched[0]
          setTemplateId(def?.id || '')
        })
        .catch((e) => {
          setTemplates([])
          showToast(e.message || 'Failed to fetch templates', 'danger')
        })
    }
  }, [cheque, companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!cheque) return
    ;(async () => {
      try {
        setLoading(true)
        const data = await chequePrintApi.cheque.preview(cheque.id, templateId || undefined)
        setPreview(data)
      } catch (e) {
        showToast(e.message || 'Failed to fetch preview', 'danger')
        setPreview(null)
      } finally {
        setLoading(false)
      }
    })()
  }, [cheque, templateId]) // eslint-disable-line react-hooks/exhaustive-deps

  const doPrint = async () => {
    try {
      setPrinting(true)
      const blob = await chequePrintApi.cheque.print(cheque.id, templateId || undefined)
      openPdfBlob(blob)
      showAlert?.('Cheque sent to printer', 'success')
      onPrinted?.()
    } catch (e) {
      showToast(e.message || 'Failed to print cheque', 'danger')
    } finally {
      setPrinting(false)
    }
  }

  const alreadyPrinted = (cheque?.print_count || 0) > 0

  return (
    <Modal show={!!cheque} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:printer-broken" className="me-2" />Print Cheque {cheque ? `#${cheque.cheque_number}` : ''}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {alreadyPrinted && (
          <Alert variant="warning" className="py-2">
            This cheque was already printed ({cheque.print_count}×). Use <strong>Reprint</strong> from the row actions (a reason is required).
          </Alert>
        )}
        <Row className="g-2 align-items-end mb-3">
          <Col md={8}>
            <UniversalSearchableDropdown
              label="Template"
              options={templateOptions}
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              placeholder="Select Template..."
              showIcon={false}
            />
          </Col>
        </Row>

        <div className="d-flex justify-content-start bg-light-subtle p-2 rounded" style={{ overflow: 'auto' }}>
          {loading ? (
            <div className="py-5"><Spinner animation="border" variant="primary" /></div>
          ) : preview ? (
            <ChequePreview page={preview} fields={preview.fields} />
          ) : (
            <p className="text-muted py-4 mb-0">No preview available. Configure a print template first.</p>
          )}
        </div>
        <p className="text-muted small mt-2 mb-0">
          The preview shows where the variable fields land on your pre-printed cheque. Use a template’s calibration / test-print to align with your printer.
        </p>
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="outline-secondary" onClick={onHide} disabled={printing}>Close</AppButton>
        <AppButton variant="primary" onClick={doPrint} disabled={printing || alreadyPrinted || !preview}>
          {printing ? <><Spinner animation="border" size="sm" className="" />Printing…</> : <><IconifyIcon icon="solar:printer-broken" className="" />Print</>}
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ChequePrintModal
