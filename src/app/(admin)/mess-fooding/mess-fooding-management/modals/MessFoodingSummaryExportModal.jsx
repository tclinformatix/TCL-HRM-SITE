'use client'

import React, { useEffect, useMemo, useState } from 'react'
import AppModal from '@/components/ui/AppModal'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'
import { formatMoney } from '../hooks/useMessFoodingHeaderTableConfig'

// The backend caps one summary export at this many headers (BULK_ACTION_LIMIT).
const MAX_HEADERS = 500

/**
 * Pay-period summary PDF: a first page summarising each chosen location's disbursements,
 * then each location's own report. Every location of the period starts ticked.
 */
const MessFoodingSummaryExportModal = ({ show, onHide, company, payPeriodId, payPeriodLabel }) => {
  const [locations, setLocations] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show || !company || !payPeriodId) {
      setLocations([])
      setSelectedIds([])
      return
    }

    let active = true
    setLoading(true)
    messFoodingHeaderApi
      .get({ company_id: company, pay_period_id: payPeriodId, page: 1, page_size: MAX_HEADERS })
      .then((res) => {
        if (!active) return
        const items = (res?.results || [])
          .map((row) => ({
            id: String(row.pk),
            name: row.mess_fooding_location || `Header #${row.pk}`,
            subtitle: `${row.status || ''} · Disbursed ${formatMoney(row.total_disbursed)}`,
          }))
          .sort((a, b) => a.name.localeCompare(b.name))
        setLocations(items)
        setSelectedIds(items.map((item) => item.id))
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load locations.', 'danger')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [show, company, payPeriodId])

  const handleToggle = (id) => {
    const key = String(id)
    setSelectedIds((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]))
  }

  const handleSelectAll = (ids, select) => {
    const keys = ids.map(String)
    setSelectedIds((prev) => (select ? Array.from(new Set([...prev, ...keys])) : prev.filter((x) => !keys.includes(x))))
  }

  const selectedCount = useMemo(() => locations.filter((item) => selectedIds.includes(item.id)).length, [locations, selectedIds])

  const handleSubmit = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (!selectedCount) {
      showToast('Select at least one location.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      // Every location ticked means "the whole period": no ids, so nothing is left out if a
      // header was added since the modal loaded.
      const allSelected = selectedCount === locations.length
      await messFoodingHeaderApi.exportSummaryPdf({
        company_id: company,
        pay_period_id: payPeriodId,
        mess_fooding_header_ids: allSelected ? undefined : selectedIds.join(','),
      })
      showToast('Summary PDF exported successfully.', 'success')
      onHide()
    } catch (err) {
      console.error('[MessFoodingSummaryExportModal] Export error:', err)
      showToast(err.message || 'Failed to export summary PDF.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Export Mess Fooding Summary"
      size="md"
      onSubmit={handleSubmit}
      submitLabel={submitting ? 'Exporting...' : 'Export PDF'}
      submitIcon="solar:file-text-broken"
      submitVariant="danger"
      submitting={submitting}
      submitDisabled={loading || submitting || !selectedCount}
      cancelLabel="Cancel">
      <div className="p-3 mb-3 border border-light-subtle rounded-3 bg-light-subtle d-flex align-items-start gap-2">
        <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-18 mt-1 flex-shrink-0" />
        <div className="fs-12 text-muted">
          The first page summarises each location&apos;s disbursements and the pay period total. It is followed by each location&apos;s full
          disbursement and collection report.
        </div>
      </div>

      <div className="mb-3">
        <div className="fs-12 text-muted">Pay Period</div>
        <div className="fw-semibold">{payPeriodLabel || '—'}</div>
      </div>

      <SearchableCheckboxList
        label="Locations"
        required
        items={locations}
        selectedIds={selectedIds}
        onToggle={handleToggle}
        onSelectAll={handleSelectAll}
        dropdown={false}
        showIdBadge={false}
        loading={loading}
        disabled={submitting}
        searchPlaceholder="Search locations..."
        emptyText="No mess fooding headers found for this pay period."
      />
      {!loading && locations.length > 0 && (
        <small className="text-muted mt-1 d-block">
          {selectedCount} of {locations.length} location{locations.length === 1 ? '' : 's'} selected
        </small>
      )}
    </AppModal>
  )
}

export default MessFoodingSummaryExportModal
