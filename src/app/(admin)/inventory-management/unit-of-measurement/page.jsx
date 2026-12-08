'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { useInventoryReportExport } from '../../utils/useInventoryReportExport';
import { uomApi, uomBulkApi } from './utils/uomApi';
import { UOM_CONFIG } from './config/module.config';
import { UOM_FORM_CONFIG } from './config/form.config';
import { useUomTableConfig } from './hooks/useUomTableConfig';

export default function UomPage() {
  const crud = useCrudList(UOM_CONFIG, uomApi);
  const { columns } = useUomTableConfig();

  const bulkUpload = useMemo(
    () => ({
      api: uomBulkApi,
      title: 'Bulk Upload UOM',
      historyTitle: 'UOM Bulk Upload History',
    }),
    []
  );

  const reportExport = useInventoryReportExport({
    slug: 'uom',
    companyId: crud.company,
  });

  return (
    <CrudListPage
      config={UOM_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={UOM_FORM_CONFIG}
      createLabel="Create UOM"
      bulkUpload={bulkUpload}
      reportExport={reportExport}
      titleIcon="solar:ruler-pen-broken"
      tableTitle="Units of Measurement"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Unit of Measurement Records.',
      }}
    />
  );
}
