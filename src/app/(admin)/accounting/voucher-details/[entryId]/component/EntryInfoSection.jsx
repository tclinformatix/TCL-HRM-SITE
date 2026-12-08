
import {
  DetailsCard,
  DetailsField,
  DetailsFormField,
  IconifyIcon,
  StatusBadge,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  formatDate,
  readEventValue,
} from '@/core';
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Col, Form, Row } from 'react-bootstrap'


import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'


import { voucherApi } from '../../../voucher-management/utils/voucherApi'
import { useCompanyFormData } from '../../../voucher-management/utils/useCompanyFormData'


const EDIT_FIELDS = [
  'company',
  'journal',
  'date',
  'period',
  'currency',
  'reference',
  'narration',
  'external_id',
  'coa_entity_type',
  'coa_entity_id',
  'coa_entity_name',
  'reference_id',
]

/** Ensure a backend-provided frontend_route (no leading slash) is app-absolute. */
const toHref = (route) => (route ? (route.startsWith('/') ? route : `/${route}`) : '#')

/** A single clickable source-document chip. */
const SourceDocLink = ({ doc }) => {
  if (!doc?.frontend_route) return null
  return (
    <Link
      href={toHref(doc.frontend_route)}
      className="btn btn-soft-primary btn-sm d-inline-flex align-items-center gap-1"
      target="_blank"
      rel="noopener noreferrer">
      <IconifyIcon icon="solar:link-broken" className="fs-13" />
      <span className="fw-semibold">{doc.source_type}:</span>
      <span className="font-monospace">{doc.source_label}</span>
    </Link>
  )
}

const EntryInfoSection = ({
  entry,
  isEditing,
  setIsEditing,
  onSubmittingChange,
  formId,
  onSaved,
  showAlert,
  signatoryUiPermissions,
  onSignatoryActionSuccess,
}) => {
  const [formData, setFormData] = useState({})

  const {
    periods,
    currencies,
    coaConfig,
    loading: companyDataLoading,
    handleCoaConfigChange,
    entityTypeIds,
    load: loadCompanyData,
  } = useCompanyFormData(showAlert)

  useEffect(() => {
    if (!isEditing) {
      return
    }

    setFormData(Object.fromEntries(EDIT_FIELDS.map((key) => [key, entry[key] ?? ''])))
    loadCompanyData(entry.company)
    if (entry.coa_entity_type) {
      handleCoaConfigChange(entry.coa_entity_type)
    }
  }, [isEditing, entry, loadCompanyData, handleCoaConfigChange])

  useEffect(() => {
    if (!formData.date || !periods.length) return
    const selectedDate = new Date(formData.date)
    const matchingPeriod = periods.find((period) => selectedDate >= new Date(period.start_date) && selectedDate <= new Date(period.end_date))
    if (matchingPeriod) {
      setFormData((previous) => ({
        ...previous,
        period: matchingPeriod.id,
      }))
    }
  }, [formData.date, periods])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((previous) => {
      const next = {
        ...previous,
        [name]: value,
      }
      if (name === 'coa_entity_id') {
        const option = (entityTypeIds || []).find((item) => String(item.value) === String(value))
        next.coa_entity_name = option?.label ?? ''
      }
      return next
    })

    if (name === 'coa_entity_type') {
      setFormData((previous) => ({
        ...previous,
        coa_entity_id: '',
        coa_entity_name: '',
      }))
      handleCoaConfigChange(value)
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    onSubmittingChange?.(true)

    try {
      const payload = {
        journal: formData.journal,
        date: formData.date,
        period: formData.period,
        currency: formData.currency,
        reference: formData.reference || '',
        narration: formData.narration || '',
        ...(formData.external_id && { external_id: formData.external_id }),
        ...(coaConfig && {
          coa_entity_type: formData.coa_entity_type,
          coa_entity_id: formData.coa_entity_id,
          coa_entity_name: formData.coa_entity_name || '',
          reference_id: formData.reference_id,
        }),
      }

      await voucherApi.update(entry.id, payload)
      showAlert('Entry updated successfully', 'success')
      setIsEditing(false)
      await onSaved()
    } catch (error) {
      showAlert(error.message || 'Failed to save entry', 'danger')
    } finally {
      onSubmittingChange?.(false)
    }
  }

  const busy = companyDataLoading
  const periodOptions = useMemo(
    () =>
      (periods || []).map((period) => ({
        value: String(period.id),
        label: `${period.name} (${formatDate(period.start_date)} – ${formatDate(period.end_date)})`,
      })),
    [periods]
  )
  const currencyLabel =
    currencies.find((currency) => String(currency.id) === String(formData.currency))?.code || entry.currency_code || entry.currency_name || '—'

  const hasRelatedDocs = entry.source_document || (entry.related_documents?.length ?? 0) > 0

  return (
    <DetailsCard
      title="Voucher Overview"
      titleTrailing={
        entry.is_system_generated ? (
          <Badge bg="info-subtle" text="info" className="d-inline-flex align-items-center gap-1 fs-11 fw-semibold">
            <IconifyIcon icon="solar:cpu-bolt-broken" className="fs-12" />
            Auto-generated{entry.system_source ? ` · from ${entry.system_source}` : ''}
          </Badge>
        ) : null
      }
      isEditing={isEditing}
      editContent={
        <>
          <Form id={formId} onSubmit={handleSave}>
            <Row className="g-3">
              <DetailsFormField label="Voucher Type" required>
                <Form.Control value={`${entry.journal_code || ''}${entry.journal_name ? ` - ${entry.journal_name}` : ''}`} disabled readOnly />
              </DetailsFormField>

              <DetailsFormField label="Voucher Date" required>
                <UniversalDatePicker type="date" name="date" value={formData.date || ''} onChange={handleChange} required disabled={busy} />
                <Form.Text className="text-muted">Moving it to another month issues a new voucher number.</Form.Text>
              </DetailsFormField>

              <DetailsFormField label="Period" required>
                <UniversalSearchableDropdown
                  name="period"
                  options={periodOptions}
                  value={formData.period ? String(formData.period) : ''}
                  onChange={(e) =>
                    handleChange({
                      target: { name: 'period', value: readEventValue(e) },
                    })
                  }
                  required
                  disabled={busy}
                  placeholder={companyDataLoading ? 'Loading Periods…' : 'Select Period'}
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Currency" required>
                <Form.Control value={currencyLabel} disabled readOnly />
              </DetailsFormField>

              <DetailsFormField label="Reference" xl={6} lg={6} sm={12}>
                <Form.Control
                  as="textarea"
                  name="reference"
                  value={formData.reference || ''}
                  onChange={handleChange}
                  placeholder="e.g., INV-2024-001"
                  disabled={busy}
                />
              </DetailsFormField>

              <DetailsFormField label="Narration" xl={6} lg={6} sm={12}>
                <Form.Control
                  as="textarea"
                  rows={2}
                  name="narration"
                  value={formData.narration || ''}
                  onChange={handleChange}
                  placeholder="Description or notes…"
                  disabled={busy}
                />
              </DetailsFormField>

              {coaConfig && (
                <>
                  <DetailsFormField label="Entity Type" required>
                    <UniversalSearchableDropdown
                      name="coa_entity_type"
                      options={coaConfig}
                      value={formData.coa_entity_type || ''}
                      onChange={handleChange}
                      required
                      disabled={busy}
                      placeholder="Select Entity Type"
                      showIcon={false}
                    />
                  </DetailsFormField>

                  <DetailsFormField label="Entity Name" required>
                    <UniversalSearchableDropdown
                      name="coa_entity_id"
                      options={entityTypeIds || []}
                      value={formData.coa_entity_id || ''}
                      onChange={handleChange}
                      required
                      disabled={busy || !formData.coa_entity_type}
                      placeholder={formData.coa_entity_type ? 'Select Entity Name' : 'Select Entity Type First'}
                      showIcon={false}
                    />
                  </DetailsFormField>

                  <DetailsFormField
                    label="Reference ID"
                    required
                    name="reference_id"
                    value={formData.reference_id || ''}
                    onChange={handleChange}
                    placeholder="Reference identifier"
                    disabled={busy}
                  />
                </>
              )}
            </Row>
          </Form>
        </>
      }>
      <DetailsField label="Voucher No" value={entry.doc_no || 'DRAFT'} fontMonospace />
      <DetailsField label="Voucher Type" value={`${entry.journal_name || '—'}${entry.journal_code ? ` (${entry.journal_code})` : ''}`} />
      <DetailsField label="Period" value={entry.period_name} />
      {/* JournalEntry.date — the date the entry posts to the ledger and the month it is numbered in. */}
      <DetailsField label="Voucher Date" value={entry.date ? formatDate(entry.date) : '—'} fontMonospace />
      <DetailsField label="Created Date" value={entry.created_at ? formatDate(entry.created_at) : '—'} fontMonospace />
      {entry.coa_entity_type && <DetailsField label="Entity Type" value={entry.coa_entity_type} />}
      {entry.coa_entity_name && <DetailsField label="Entity Name" value={entry.coa_entity_name} />}
      {entry.reference_id && <DetailsField label="Reference ID" value={entry.reference_id} fontMonospace />}
      <DetailsField label="Status">
        <StatusBadge value={entry.status} />
      </DetailsField>
      <DetailsField label="Reference" xl={12} lg={12} sm={12}>
        <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
          {entry.reference || '—'}
        </span>
      </DetailsField>
      <DetailsField label="Narration" xl={12} lg={12} sm={12}>
        <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
          {entry.narration || '—'}
        </span>
      </DetailsField>
      {hasRelatedDocs && (
        <DetailsField label="Related Documents" xl={12} lg={12} sm={12}>
          <div className="d-flex flex-wrap gap-2">
            <SourceDocLink doc={entry.source_document} />
            {(entry.related_documents || []).map((doc) => (
              <SourceDocLink key={`${doc.source_model}-${doc.source_id}`} doc={doc} />
            ))}
          </div>
        </DetailsField>
      )}

      <Col xs={12}>
        <hr className="my-2" />
        <div className="d-flex justify-content-end">
          <SignatoryApprovalButton
            signatory_details={entry.signatory_details ?? {}}
            signatory_history={entry.signatory_history ?? {}}
            objectId={entry.id}
            modelName="journalentry"
            status={entry.status}
            uiPermissions={signatoryUiPermissions}
            onActionSuccess={onSignatoryActionSuccess}
          />
        </div>
      </Col>
    </DetailsCard>
  )
}

export default EntryInfoSection
