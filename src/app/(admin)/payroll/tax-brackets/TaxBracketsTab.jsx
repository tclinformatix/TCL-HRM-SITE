'use client';

import React, { useState, useCallback } from 'react';
import { CrudListPage, useCrudList, useModal } from '@/core';

import { TAX_BRACKETS_CONFIG } from './config/module.config';
import { taxBracketApi } from './utils/taxBracketApi';
import { useTaxBracketTableConfig } from './hooks/useTaxBracketTableConfig';
import CreateTaxBracketModal from './modals/CreateTaxBracketModal';
import EditTaxBracketModal from './modals/EditTaxBracketModal';
import ViewTaxBracketModal from './modals/ViewTaxBracketModal';

export const TaxBracketsTab = ({ isTab = false }) => {
  const crud = useCrudList(TAX_BRACKETS_CONFIG, taxBracketApi);
  const { columns } = useTaxBracketTableConfig();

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
      config={TAX_BRACKETS_CONFIG}
      crud={crud}
      columns={columns}
      title={isTab ? false : TAX_BRACKETS_CONFIG.title}
      tableTitle="Tax Brackets List"
      titleIcon="solar:list-broken"
      isNavigation={false}
      onView={handleOpenView}
      onRowClick={handleOpenView}
      CreateModal={CreateTaxBracketModal}
      EditModal={EditTaxBracketModal}
      createModalProps={{
        companies: crud.companies,
        companyId: crud.company,
      }}
      editModalProps={{
        companies: crud.companies,
        companyId: crud.company,
      }}
    >
      <ViewTaxBracketModal
        show={viewModal.open}
        onHide={handleCloseView}
        recordId={viewingRecordId}
      />
    </CrudListPage>
  );
};

export default TaxBracketsTab;
