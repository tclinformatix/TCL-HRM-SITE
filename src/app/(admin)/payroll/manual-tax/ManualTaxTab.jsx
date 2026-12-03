'use client';

import React, { useState, useCallback } from 'react';
import { CrudListPage, useCrudList, useModal } from '@/core';

import { MANUAL_TAX_CONFIG } from './config/module.config';
import { manualTaxApi } from './utils/manualTaxApi';
import { useManualTaxTableConfig } from './hooks/useManualTaxTableConfig';
import CreateManualTaxModal from './modals/CreateManualTaxModal';
import EditManualTaxModal from './modals/EditManualTaxModal';
import ViewManualTaxModal from './modals/ViewManualTaxModal';

export const ManualTaxTab = ({ isTab = false }) => {
  const crud = useCrudList(MANUAL_TAX_CONFIG, manualTaxApi);
  const { columns } = useManualTaxTableConfig();

  const viewModal = useModal();
  const [viewingRecordId, setViewingRecordId] = useState(null);

  const handleOpenView = useCallback(
    (record) => {
      if (!record?.id) return;
      setViewingRecordId(record.id);
      viewModal.show();
    },
    [viewModal]
  );

  const handleCloseView = useCallback(() => {
    viewModal.hide();
    setViewingRecordId(null);
  }, [viewModal]);

  return (
    <CrudListPage
      config={MANUAL_TAX_CONFIG}
      crud={crud}
      columns={columns}
      title={isTab ? false : MANUAL_TAX_CONFIG.title}
      tableTitle="Manual Tax List"
      titleIcon="solar:banknote-broken"
      isNavigation={false}
      onView={handleOpenView}
      onRowClick={handleOpenView}
      CreateModal={CreateManualTaxModal}
      EditModal={EditManualTaxModal}
      createModalProps={{
        companies: crud.companies,
        companyId: crud.company,
      }}
      editModalProps={{
        companies: crud.companies,
        companyId: crud.company,
      }}
    >
      <ViewManualTaxModal
        show={viewModal.open}
        onHide={handleCloseView}
        recordId={viewingRecordId}
      />
    </CrudListPage>
  );
};

export default ManualTaxTab;
