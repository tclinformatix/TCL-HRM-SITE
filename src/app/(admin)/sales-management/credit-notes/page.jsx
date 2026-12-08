'use client';

import React, { useCallback } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { creditNoteCrudApi } from '../_shared/salesO2cApi';
import SalesNoteFormModal from '../_shared/SalesNoteFormModal';
import { CREDIT_NOTES_CONFIG } from './config/module.config';
import { useCreditNoteTableConfig } from './hooks/useCreditNoteTableConfig';

export default function CreditNotesPage() {
  const crud = useCrudList(CREDIT_NOTES_CONFIG, creditNoteCrudApi);
  const { columns } = useCreditNoteTableConfig();

  const CreateCreditModal = useCallback(
    (modalProps) => <SalesNoteFormModal kind="credit" {...modalProps} />,
    []
  );

  return (
    <CrudListPage
      config={CREDIT_NOTES_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateCreditModal}
      createModalProps={{
        companies: crud.companies,
      }}
    />
  );
}
