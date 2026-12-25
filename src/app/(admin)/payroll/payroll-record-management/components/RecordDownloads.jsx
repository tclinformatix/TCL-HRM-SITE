'use client';

import React from 'react';
import { RichActionDropdown, showToast } from '@/core';
import { payrollRecordApi } from '../utils/payrollRecordApi';
import { useDownload } from '../hooks/useDownload';

/**
 * PDF and Excel of the report behind the current tab, plus a run's own documents.
 *
 * @param {{slug: string, name: string, filters: object}} props.report
 * @param {object} [props.run] - offers this run's payroll sheet and payslips
 * @param {string} [props.note] - what on screen the files do not follow
 */
export default function RecordDownloads({ companyId, report, run = null, note = '' }) {
  const { downloading, download } = useDownload();
  const request = { companyId, slug: report.slug, filters: report.filters };

  const preview = () => {
    try {
      payrollRecordApi.previewReport(request);
    } catch (error) {
      showToast(error?.message || 'The PDF could not be opened.', 'danger');
    }
  };

  const sheet = (format) => () =>
    download(() => payrollRecordApi.downloadPayrollSheet({ companyId, run, format }));

  const items = [
    {
      label: `${report.name} (PDF)`,
      icon: 'solar:file-text-broken',
      iconVariant: 'danger',
      subtitle: note || undefined,
      onClick: preview,
    },
    {
      label: `${report.name} (Excel)`,
      icon: 'solar:document-add-broken',
      iconVariant: 'success',
      subtitle: note || undefined,
      onClick: () => download(() => payrollRecordApi.downloadReport(request)),
    },
    ...(run
      ? [
          {
            label: 'Payroll sheet (PDF)',
            icon: 'solar:bill-list-broken',
            iconVariant: 'danger',
            onClick: sheet('pdf'),
          },
          {
            label: 'Payroll sheet (Excel)',
            icon: 'solar:bill-list-broken',
            iconVariant: 'success',
            onClick: sheet('excel'),
          },
          {
            label: 'All payslips (PDF)',
            icon: 'solar:documents-broken',
            iconVariant: 'primary',
            disabled: !run.is_final,
            disabledReason: run.is_final ? undefined : 'Available once the run is finalized',
            onClick: () => download(() => payrollRecordApi.downloadPayslips({ companyId, run })),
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
