'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { OVERTIME_RECORD_CONFIG } from './config/module.config';
import { overtimeRecordApi } from './utils/overtimeRecordApi';
import { useOvertimeRecordTableConfig } from './hooks/useOvertimeRecordTableConfig';
import CreateEditOvertimeRecordModal from './modals/CreateEditOvertimeRecordModal';

/**
 * Overtime Record Tab Container (Archetype A embedded inside Overtime Hub).
 * Powered declaratively by useCrudList and CrudListPage.
 */
export function OvertimeRecordTab({ isTab = true }) {
  const crud = useCrudList(OVERTIME_RECORD_CONFIG, overtimeRecordApi);
  const { columns } = useOvertimeRecordTableConfig({
    basePath: OVERTIME_RECORD_CONFIG.basePath,
    companyId: crud.company,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      title={isTab ? false : undefined}
      viewportLocked={!isTab}
      CreateModal={CreateEditOvertimeRecordModal}
      EditModal={CreateEditOvertimeRecordModal}
      createModalProps={{ preselectedCompany: crud.company }}
      editModalProps={{ preselectedCompany: crud.company }}
    />
  );
}

export default OvertimeRecordTab;
