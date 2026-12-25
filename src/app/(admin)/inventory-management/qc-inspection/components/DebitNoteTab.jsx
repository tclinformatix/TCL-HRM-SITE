'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { debitNoteApi } from '../utils/debitNoteApi';
import { DEBIT_NOTE_CONFIG } from '../../debit-note/config/module.config';
import { useDebitNoteTableConfig } from '../hooks/useDebitNoteTableConfig';

export function DebitNoteTab() {
  const crud = useCrudList(DEBIT_NOTE_CONFIG, debitNoteApi);
  const { columns } = useDebitNoteTableConfig();

  const actions = useMemo(() => [{ key: 'view' }, { key: 'history' }], []);

  return (
    <CrudListPage
      title={false}
      config={DEBIT_NOTE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:document-text-broken"
      tableTitle="All Debit Notes"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select a company to view and manage its debit notes.',
      }}
    />
  );
}

export default DebitNoteTab;
