'use client';

import { CrudListPage, useCrudList } from '@/core';
import { SIGNATORY_ENGINE_CONFIG } from './config/module.config';
import { ENGINE_FORM_CONFIG } from './config/form.config';
import { signatoryEngineApi } from './utils/signatoryEngineApi';
import { useSignatoryEngineTableConfig } from './hooks/useSignatoryEngineTableConfig';

function SignatoryEngineContent() {
  const crud = useCrudList(SIGNATORY_ENGINE_CONFIG, signatoryEngineApi);
  const { columns } = useSignatoryEngineTableConfig({ companyId: crud.company });

  return (
    <CrudListPage
      config={SIGNATORY_ENGINE_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={ENGINE_FORM_CONFIG}
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Signatory Engines.',
      }}
    />
  );
}

export default function SignatoryEnginePage() {
  return <SignatoryEngineContent />;
}
