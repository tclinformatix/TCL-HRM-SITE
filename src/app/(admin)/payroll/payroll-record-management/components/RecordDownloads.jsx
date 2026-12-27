'use client';

import React from 'react';
import { RichActionDropdown, showToast } from '@/core';
import { payrollRecordApi } from '../utils/payrollRecordApi';
import { useDownload } from '../hooks/useDownload';

/** What narrows a report, leaving out what names its subject. */
const narrowing = ({
  payroll_run_id,
  pay_period_id,
  compare_period_id,
  employee_id,
  change_limit,
  ...filters
}) =>
  Object.fromEntries(
    // A change limit alone hides nothing.
    Object.entries({ ...filters, ...(filters.flag ? { change_limit } : {}) }).filter(
      ([, value]) => Boolean(value)
    )
  );

/**
 * PDF and Excel of the report behind the current tab, plus a run's own documents. Every file
 * follows the filters and search on screen, and says so while any are on.
 *
 * @param {{slug: string, name: string, filters: object}} props.report
 * @param {object} [props.run] - offers this run's payroll sheet and payslips
 */
export default function RecordDownloads({ companyId, report, run = null }) {
  const { downloading, download } = useDownload();
  const request = { companyId, slug: report.slug, filters: report.filters };

  const filters = narrowing(report.filters);
  const subtitle = Object.keys(filters).length ? 'Only the records your filters show' : undefined;

  const preview = () => {
    try {
      payrollRecordApi.previewReport(request);
    } catch (error) {
      showToast(error?.message || 'The PDF could not be opened.', 'danger');
    }
  };

  const sheet = (format) => () =>
    download(() => payrollRecordApi.downloadPayrollSheet({ companyId, run, format, filters }));

  const items = [
    {
      label: `${report.name} (PDF)`,
      icon: 'solar:file-text-broken',
      iconVariant: 'danger',
      subtitle,
      onClick: preview,
    },
    {
      label: `${report.name} (Excel)`,
      icon: 'solar:document-add-broken',
      iconVariant: 'success',
      subtitle,
      onClick: () => download(() => payrollRecordApi.downloadReport(request)),
    },
    ...(run
      ? [
          {
            label: 'Payroll sheet (PDF)',
            icon: 'solar:bill-list-broken',
            iconVariant: 'danger',
            subtitle,
            onClick: sheet('pdf'),
          },
          {
            label: 'Payroll sheet (Excel)',
            icon: 'solar:bill-list-broken',
            iconVariant: 'success',
            subtitle,
            onClick: sheet('excel'),
          },
          {
            label: 'All payslips (PDF)',
            icon: 'solar:documents-broken',
            iconVariant: 'primary',
            subtitle,
            disabled: !run.is_final,
            disabledReason: run.is_final ? undefined : 'Available once the run is finalized',
            onClick: () => download(() => payrollRecordApi.downloadPayslips({ companyId, run, filters })),
          },
        ]
      : []),
  ];

  return (
    <RichActionDropdown
      id="payroll-record-downloads"
      label="Download"
      icon="solar:download-broken"
      variant="outline-primary"
      items={items}
      loading={downloading}
    />
  );
}
