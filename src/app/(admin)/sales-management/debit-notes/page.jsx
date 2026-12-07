'use client';

import React, { useCallback } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { NoteModal } from '@/components/sales/NoteModals';
import { debitNoteCrudApi } from '../_shared/salesO2cApi';
import { DEBIT_NOTES_CONFIG } from './config/module.config';
import { useDebitNoteTableConfig } from './hooks/useDebitNoteTableConfig';

export default function DebitNotesPage() {
  const crud = useCrudList(DEBIT_NOTES_CONFIG, debitNoteCrudApi);
  const { columns } = useDebitNoteTableConfig();

  const CreateDebitModal = useCallback(
    (modalProps) => <NoteModal kind="debit" {...modalProps} />,
    []
  );

  return (
    <CrudListPage
      config={DEBIT_NOTES_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateDebitModal}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
