'use client';

import React, { useMemo, useState, useCallback } from 'react';
import { AppButton, CrudTabTable, showToast } from '@/core';
import { COLLECTION_RECORDS_TAB_CONFIG } from './config/tab.config';
import { useCollectionRecordsTableConfig } from './config/table.config';
import {
  messFoodingDebitedApi,
  messFoodingDebitedBulkApi,
} from '../../utils/messFoodingCollectionApi';
import CreateMessFoodingDebitedModal from './modals/CreateMessFoodingDebitedModal';
import EditMessFoodingDebitedModal from './modals/EditMessFoodingDebitedModal';

/**
 * Collection Records Sub-Module Tab
 *
 * Implemented with universal CrudTabTable engine:
 * - Declarative RBAC permission scoping (FEATURE_KEYS.MESS_FOODING_COLLECTION)
 * - Automatic dual-gating against parent mess fooding header status
 * - Namespaced URL pagination and search state
 * - Managed modal lifecycles (Create line-by-line, Edit, Bulk Upload, Excel Export, Delete, Audit History)
 */
export default function CollectionRecordsTab({
  record,
  headerRecord,
  reload,
}) {
  const activeRecord = record || headerRecord;
  const { columns } = useCollectionRecordsTableConfig();
  const [exporting, setExporting] = useState(false);

  const companyId = useMemo(
    () =>
      activeRecord?.pay_period_information?.company ??
      activeRecord?.company_id ??
      activeRecord?.company ??
      '',
    [activeRecord]
  );

  const payPeriodId = useMemo(
    () =>
      activeRecord?.pay_period_information?.id ||
      activeRecord?.pay_period?.id ||
      activeRecord?.pay_period_id ||
      activeRecord?.pay_period ||
      '',
    [activeRecord]
  );

  const headerId = activeRecord?.pk ?? activeRecord?.id ?? '';

  const bulkUploadConfig = useMemo(
    () => ({
      api: messFoodingDebitedBulkApi,
      templateParams: payPeriodId ? { pay_period_id: payPeriodId } : {},
    }),
    [payPeriodId]
  );

  // Keep the multi-row Create modal open after each line save while refreshing table + header KPIs.
  const handleCreateRow = useCallback(
    async (payload, crudTab) => {
      try {
        const res = await messFoodingDebitedApi.create(payload);
        showToast('Collection record added successfully.', 'success');
        await crudTab?.refetch?.();
        reload?.();
        return res;
      } catch (err) {
        showToast(err?.message || 'Failed to add collection record.', 'danger');
        throw err;
      }
    },
    [reload]
  );

  const handleExportExcel = useCallback(async () => {
    if (!companyId || !payPeriodId || !headerId) {
      showToast('Missing header context for Excel export.', 'warning');
      return;
    }
    setExporting(true);
    try {
      await messFoodingDebitedApi.exportExcel({
        company_id: companyId,
        pay_period_id: payPeriodId,
        mess_fooding_header_id: headerId,
      });
      showToast('Exported collection records to Excel.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export collection records.', 'danger');
    } finally {
      setExporting(false);
    }
  }, [companyId, payPeriodId, headerId]);

  const renderExtraHeaderActions = useCallback(
    ({ can }) => {
      if (!can?.export && !can?.excel_export) return null;
      return (
        <AppButton
          key="collection-export-excel"
          size="sm"
          variant="outline-secondary"
          icon="solar:file-download-broken"
          onClick={handleExportExcel}
          loading={exporting}
          disabled={exporting || !companyId || !payPeriodId || !headerId}
        >
          Export Excel
        </AppButton>
      );
    },
    [handleExportExcel, exporting, companyId, payPeriodId, headerId]
  );

  return (
    <CrudTabTable
      config={COLLECTION_RECORDS_TAB_CONFIG}
      api={messFoodingDebitedApi}
      parentRecord={activeRecord}
      columns={columns}
      CreateModal={CreateMessFoodingDebitedModal}
      EditModal={EditMessFoodingDebitedModal}
      onCreateSubmit={handleCreateRow}
      bulkUpload={bulkUploadConfig}
      headerActions={renderExtraHeaderActions}
      onMutationSuccess={reload}
    />
  );
}
