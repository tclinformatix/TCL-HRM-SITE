'use client';

import React, { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFSearchableCheckboxList,
  IconifyIcon,
  showToast,
  formatCurrency,
} from '@/core';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';

// The backend caps one summary export at this many headers (BULK_ACTION_LIMIT).
const MAX_HEADERS = 500;

/**
 * Pay-period summary PDF: a first page summarising each chosen location's disbursements,
 * then each location's own report. Every location of the period starts ticked.
 */
const MessFoodingSummaryExportModal = ({ show, onHide, company, payPeriodId, payPeriodLabel }) => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    defaultValues: { selectedIds: [] },
  });

  const selectedIds = useWatch({ control: form.control, name: 'selectedIds' }) || [];
  const selectedCount = selectedIds.length;

  useEffect(() => {
    if (!show || !company || !payPeriodId) {
      setLocations([]);
      form.reset({ selectedIds: [] });
      return;
    }

    let active = true;
    setLoading(true);
    messFoodingManagementApi
      .get({ company_id: company, pay_period_id: payPeriodId, page: 1, page_size: MAX_HEADERS })
      .then((res) => {
        if (!active) return;
        const items = (res?.results || [])
          .map((row) => ({
            id: String(row.pk),
            name: row.mess_fooding_location || `Header #${row.pk}`,
            subtitle: `${row.status || ''} · Disbursed ${formatCurrency(row.total_disbursed)}`,
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setLocations(items);
        form.reset({ selectedIds: items.map((item) => item.id) });
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load locations.', 'danger');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [show, company, payPeriodId, form]);

  const handleSubmit = async (values) => {
    const ids = values?.selectedIds || [];
    if (!ids.length) {
      showToast('Select at least one location.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      // Every location ticked means "the whole period": no ids, so nothing is left out if a
      // header was added since the modal loaded.
      const allSelected = ids.length === locations.length;
      await messFoodingManagementApi.exportSummaryPdf({
        company_id: company,
        pay_period_id: payPeriodId,
        mess_fooding_header_ids: allSelected ? undefined : ids.map(String).join(','),
      });
      showToast('Summary PDF exported successfully.', 'success');
      onHide();
    } catch (err) {
      console.error('[MessFoodingSummaryExportModal] Export error:', err);
      showToast(err.message || 'Failed to export summary PDF.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Export Mess Fooding Summary"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitLabel={submitting ? 'Exporting...' : 'Export PDF'}
      submitIcon="solar:file-text-broken"
      submitVariant="danger"
      submitting={submitting}
      submitDisabled={loading || submitting || !selectedCount}
      cancelLabel="Cancel"
    >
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

      {loading ? (
        <div className="text-muted fs-13 py-3">Loading locations...</div>
      ) : (
        <RHFSearchableCheckboxList
          name="selectedIds"
          label="Locations"
          required
          options={locations}
          valueKey="id"
          labelKey="name"
          subLabelKey="subtitle"
          disabled={submitting}
          placeholder="Search locations..."
          emptyText="No mess fooding headers found for this pay period."
        />
      )}
      {!loading && locations.length > 0 && (
        <small className="text-muted mt-1 d-block">
          {selectedCount} of {locations.length} location{locations.length === 1 ? '' : 's'} selected
        </small>
      )}
    </CrudModal>
  );
};

export default MessFoodingSummaryExportModal;
