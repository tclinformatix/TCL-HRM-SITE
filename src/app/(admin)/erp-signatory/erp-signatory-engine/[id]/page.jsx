'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { CrudDetailsPage, CrudTabTable, guideAnchor } from '@/core';
import { SIGNATORY_ENGINE_CONFIG } from '../config/module.config';
import { SIGNATORY_ENGINE_DETAIL_CONFIG } from '../config/detail.config';
import { signatoryEngineApi } from '../utils/signatoryEngineApi';
import EditEngineModal from '../modals/EditEngineModal';

import { SIGNATORY_LAYER_TAB_CONFIG } from '../../erp-signatory-layers/config/module.config';
import { signatoryLayerApi } from '../../erp-signatory-layers/utils/signatoryLayerApi';
import { useSignatoryLayerTableConfig } from '../../erp-signatory-layers/hooks/useSignatoryLayerTableConfig';
import CreateLayerModal from '../../erp-signatory-layers/modals/CreateLayerModal';
import EditLayerModal from '../../erp-signatory-layers/modals/EditLayerModal';
import ViewLayerModal from '../../erp-signatory-layers/modals/ViewLayerModal';

export default function SignatoryEngineDetailsPage() {
  const [viewingLayer, setViewingLayer] = useState(null);

  const handleViewLayer = useCallback((row) => {
    setViewingLayer(row);
  }, []);

  const { columns: layerColumns } = useSignatoryLayerTableConfig({
    onViewSignatories: handleViewLayer,
  });

  const buildLayerRowActions = useMemo(
    () => (defaultActions) => [
      {
        key: 'view',
        label: 'View Signatories',
        icon: 'solar:eye-broken',
        variant: 'info',
        onClick: handleViewLayer,
      },
      ...defaultActions,
    ],
    [handleViewLayer]
  );

  return (
    <CrudDetailsPage
      config={SIGNATORY_ENGINE_CONFIG}
      detailConfig={SIGNATORY_ENGINE_DETAIL_CONFIG}
      api={signatoryEngineApi}
      EditModal={EditEngineModal}
      extraModals={
        <ViewLayerModal
          show={Boolean(viewingLayer)}
          onHide={() => setViewingLayer(null)}
          layer={viewingLayer}
        />
      }
    >
      {({ record }) =>
        record ? (
          <div {...guideAnchor('erp-signatory-engine/detail.layers')}>
            <CrudTabTable
              config={SIGNATORY_LAYER_TAB_CONFIG}
              api={signatoryLayerApi}
              parentRecord={record}
              columns={layerColumns}
              rowActions={buildLayerRowActions}
              CreateModal={CreateLayerModal}
              EditModal={EditLayerModal}
              colProps={false}
            />
          </div>
        ) : null
      }
    </CrudDetailsPage>
  );
}
