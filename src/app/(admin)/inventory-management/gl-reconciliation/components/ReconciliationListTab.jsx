'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { glReconciliationApi } from '../utils/glReconciliationApi';
import { GL_RECONCILIATION_CONFIG } from '../config/module.config';
import { useReconciliationTableConfig } from '../hooks/useReconciliationTableConfig';
import CreateReconciliationModal from './CreateReconciliationModal';

export function ReconciliationListTab() {
  const crud = useCrudList(GL_RECONCILIATION_CONFIG, glReconciliationApi);
  const { columns } = useReconciliationTableConfig();

  const actions = useMemo(() => [{ key: 'view' }], []);

  return (
    <CrudListPage
      title={false}
      config={GL_RECONCILIATION_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:clipboard-check-broken"
      tableTitle="Period Reconciliations"
      CreateModal={CreateReconciliationModal}
      createModalProps={{ companyId: crud.company }}
      createLabel="New Reconciliation"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select a company to view its inventory GL reconciliations.',
      }}
    />
  );
}

export default ReconciliationListTab;
