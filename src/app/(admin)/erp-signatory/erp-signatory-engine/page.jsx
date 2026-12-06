'use client';

import React from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { SIGNATORY_ENGINE_CONFIG } from './config/module.config';
import { signatoryEngineApi } from './utils/signatoryEngineApi';
import { useSignatoryEngineTableConfig } from './hooks/useSignatoryEngineTableConfig';
import CreateEngineModal from './modals/CreateEngineModal';
import EditEngineModal from './modals/EditEngineModal';

export default function SignatoryEnginePage() {
  const crud = useCrudList(SIGNATORY_ENGINE_CONFIG, signatoryEngineApi);
  const { columns } = useSignatoryEngineTableConfig({ companyId: crud.company });

  return (
    <CrudListPage
      config={SIGNATORY_ENGINE_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateEngineModal}
      EditModal={EditEngineModal}
    />
  );
}
