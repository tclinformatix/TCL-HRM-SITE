'use client';

import { useMemo } from 'react';
import { CrudDetailsPage, CrudTabTable, guideAnchor } from '@/core';
import { SIGNATORY_ENGINE_CONFIG } from '../config/module.config';
import { SIGNATORY_ENGINE_DETAIL_CONFIG } from '../config/detail.config';
import { ENGINE_FORM_CONFIG } from '../config/form.config';
import { signatoryEngineApi } from '../utils/signatoryEngineApi';

import { SIGNATORY_LAYER_TAB_CONFIG } from '../../erp-signatory-layers/config/module.config';
import { SIGNATORY_LAYER_DETAIL_CONFIG } from '../../erp-signatory-layers/config/detail.config';
import { buildSignatoryLayerFormConfig } from '../../erp-signatory-layers/config/form.config';
import { signatoryLayerApi } from '../../erp-signatory-layers/utils/signatoryLayerApi';
import { useSignatoryLayerTableConfig } from '../../erp-signatory-layers/hooks/useSignatoryLayerTableConfig';

function EngineLayersSection({ record, columns }) {
  const companyId = record?.company || record?.company_id || '';

  const formConfig = useMemo(
    () =>
      buildSignatoryLayerFormConfig({
        companyId,
        engine: record,
        utilsApi: signatoryLayerApi.getUtils,
      }),
    [companyId, record]
  );

  return (
    <div {...guideAnchor('erp-signatory-engine/detail.layers')}>
      <CrudTabTable
        config={SIGNATORY_LAYER_TAB_CONFIG}
        api={signatoryLayerApi}
        parentRecord={record}
        columns={columns}
        formConfig={formConfig}
        detailConfig={SIGNATORY_LAYER_DETAIL_CONFIG}
        colProps={false}
      />
    </div>
  );
}

function SignatoryEngineDetailsContent() {
  const { columns: layerColumns } = useSignatoryLayerTableConfig();

  return (
    <CrudDetailsPage
      config={SIGNATORY_ENGINE_CONFIG}
      detailConfig={SIGNATORY_ENGINE_DETAIL_CONFIG}
      api={signatoryEngineApi}
      formConfig={ENGINE_FORM_CONFIG}
    >
      {({ record }) =>
        record ? <EngineLayersSection record={record} columns={layerColumns} /> : null
      }
    </CrudDetailsPage>
  );
}

export default function SignatoryEngineDetailsPage() {
  return <SignatoryEngineDetailsContent />;
}
