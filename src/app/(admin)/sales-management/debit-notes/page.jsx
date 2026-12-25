'use client';

import React, { useCallback } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { debitNoteCrudApi } from '../_shared/salesO2cApi';
import SalesNoteFormModal from '../_shared/SalesNoteFormModal';
import { DEBIT_NOTES_CONFIG } from './config/module.config';
import { useDebitNoteTableConfig } from './hooks/useDebitNoteTableConfig';

export default function DebitNotesPage() {
  const crud = useCrudList(DEBIT_NOTES_CONFIG, debitNoteCrudApi);
  const { columns } = useDebitNoteTableConfig();

  const CreateDebitModal = useCallback(
    (modalProps) => <SalesNoteFormModal kind="debit" {...modalProps} />,
    []
  );

  return (
    <CrudListPage
      config={DEBIT_NOTES_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateDebitModal}
      createModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
