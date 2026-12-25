'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { INTERCOMPANY_CONFIG } from './config/module.config';
import { intercompanyApi } from './utils/intercompanyApi';
import { useIntercompanyTableConfig } from './hooks/useIntercompanyTableConfig';
import RelationModal from './modals/RelationModal';

export default function IntercompanyPage() {
  const crud = useCrudList(INTERCOMPANY_CONFIG, intercompanyApi);
  const { columns } = useIntercompanyTableConfig();

  const modalProps = useMemo(
    () => (crud.company ? { defaultCompany: crud.company } : {}),
    [crud.company]
  );

  return (
    <CrudListPage
      config={INTERCOMPANY_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={RelationModal}
      createModalProps={modalProps}
      EditModal={RelationModal}
      editModalProps={modalProps}
    />
  );
}
