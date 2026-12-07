'use client';

import React, { useCallback } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { NoteModal } from '@/components/sales/NoteModals';
import { creditNoteCrudApi } from '../_shared/salesO2cApi';
import { CREDIT_NOTES_CONFIG } from './config/module.config';
import { useCreditNoteTableConfig } from './hooks/useCreditNoteTableConfig';

export default function CreditNotesPage() {
  const crud = useCrudList(CREDIT_NOTES_CONFIG, creditNoteCrudApi);
  const { columns } = useCreditNoteTableConfig();

  const CreateCreditModal = useCallback(
    (modalProps) => <NoteModal kind="credit" {...modalProps} />,
    []
  );

  return (
    <CrudListPage
      config={CREDIT_NOTES_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateCreditModal}
      createModalProps={{
        companyId: crud.company,
      }}
    />
  );
}
