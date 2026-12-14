'use client';

import { useMemo, useState } from 'react';
import {
  FEATURE_KEYS,
  buildReportQuery,
  downloadBlob,
  openPdfPreview,
  showToast,
  useFeaturePermissions,
} from '@/core';
import { inventoryReportApi } from '../inventory-reports/utils/inventoryReportApi';

/**
 * Shared declarative `reportExport` builder for inventory-management list pages.
 * Integrates directly with CrudListPage's `reportExport` slot (`ExportDropdown` PDF & Excel).
 */
export function useInventoryReportExport({
  slug,
  companyId,
  filters = {},
  canExport,
  reportApi = inventoryReportApi,
} = {}) {
  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);
  const [exportFormat, setExportFormat] = useState(null);
  const filtersKey = JSON.stringify(filters || {});

  const resolvedCanExport = canExport !== undefined ? Boolean(canExport) : Boolean(reportsCan?.export);

  return useMemo(() => {
    if (!resolvedCanExport || !companyId || !slug) return null;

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
  }, [resolvedCanExport, companyId, slug, filtersKey, exportFormat, reportApi]);
}

export default useInventoryReportExport;
