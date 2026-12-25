'use client';

import { useMemo, useState } from 'react';
import { buildReportQuery, downloadBlob, openPdfPreview, showToast } from '@/core';
import { projectReportApi } from './projectReportApi';

/**
 * Shared declarative `reportExport` builder for project-management list pages.
 * Integrates directly with CrudListPage's `reportExport` slot (`ExportDropdown` PDF & Excel).
 */
export function useProjectReportExport({
  slug,
  companyId,
  filters = {},
  canExport = true,
  reportApi = projectReportApi,
} = {}) {
  const [exportFormat, setExportFormat] = useState(null);
  const filtersKey = JSON.stringify(filters || {});

  return useMemo(() => {
    if (!canExport || !companyId || !slug) return null;

    const parsedFilters = JSON.parse(filtersKey);

    return {
      exportFormat,
      onPdf: () => {
        setExportFormat('pdf');
        try {
          openPdfPreview({
            path: reportApi.reportPdfPath(slug),
            query: buildReportQuery(companyId, parsedFilters),
          });
        } catch (err) {
          showToast(err?.message || 'Failed to open the PDF report.', 'danger');
        } finally {
          setExportFormat(null);
        }
      },
      onExcel: async () => {
        setExportFormat('excel');
        try {
          const { blob, filename } = await reportApi.downloadExcel(
            slug,
            companyId,
            parsedFilters
          );
          downloadBlob(blob, filename);
        } catch (err) {
          showToast(err?.message || 'Failed to download the Excel report.', 'danger');
        } finally {
          setExportFormat(null);
        }
      },
    };
  }, [canExport, companyId, slug, filtersKey, exportFormat, reportApi]);
}

export default useProjectReportExport;