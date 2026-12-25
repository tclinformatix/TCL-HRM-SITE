'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { SIGNATORY_LAYERS_CONFIG } from '../config/module.config';
import { signatoryLayerDetailConfig } from '../config/detail.config';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import EditSignatoryLayerModal from '../modals/EditSignatoryLayerModal';
import AssignedSignatoriesCard from '../components/AssignedSignatoriesCard';

/**
 * Signatory Layer Details Page Container (Archetype A)
 * Declarative details view powered by CrudDetailsPage and signatoryLayerDetailConfig.
 */
export default function SignatoryLayerDetailsPage() {
  return (
    <CrudDetailsPage
      config={SIGNATORY_LAYERS_CONFIG}
      detailConfig={signatoryLayerDetailConfig}
      api={signatoryLayerApi}
      EditModal={EditSignatoryLayerModal}
      afterSections={({ record }) =>
        record ? <AssignedSignatoriesCard record={record} /> : null
      }
    />
  );
}
