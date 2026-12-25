'use client';

import React, { useState, useCallback } from 'react';
import { useCrudList, useModal, CrudListPage } from '@/core';
import { OVERTIME_TYPE_CONFIG } from './config/module.config';
import { overtimeTypeApi } from './utils/overtimeTypeApi';
import { useOvertimeTypeTableConfig } from './hooks/useOvertimeTypeTableConfig';
import CreateEditOvertimeTypeModal from './modals/CreateEditOvertimeTypeModal';
import ViewOvertimeTypeModal from './modals/ViewOvertimeTypeModal';

/**
 * Overtime Type Tab Container (Archetype A embedded inside Overtime Hub).
 * Powered declaratively by useCrudList and CrudListPage.
 */
export function OvertimeTypeTab({ isTab = true }) {
  const crud = useCrudList(OVERTIME_TYPE_CONFIG, overtimeTypeApi);
  const { columns } = useOvertimeTypeTableConfig();

  const viewModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenView = useCallback(
    (record) => {
      setSelectedRecord(record);
      viewModal.show();
    },
    [viewModal]
  );

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      title={isTab ? false : undefined}
      viewportLocked={!isTab}
      isNavigation={false}
      onView={handleOpenView}
      onRowClick={handleOpenView}
      CreateModal={CreateEditOvertimeTypeModal}
      EditModal={CreateEditOvertimeTypeModal}
      createModalProps={{ preselectedCompany: crud.company }}
      editModalProps={{ preselectedCompany: crud.company }}
    >
      <ViewOvertimeTypeModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
      />
    </CrudListPage>
  );
}

export default OvertimeTypeTab;
