'use client';

import { CrudConfigPage } from '@/core';
import { productionConfigApi } from '@/components/production/productionApi';
import { PRODUCTION_CONFIGURATION_CONFIG } from './config/module.config';
import { PRODUCTION_CONFIGURATION_FORM_CONFIG } from './config/form.config';

export default function ProductionConfigurationPage() {
  return (
    <CrudConfigPage
      config={PRODUCTION_CONFIGURATION_CONFIG}
      api={productionConfigApi}
      formConfig={PRODUCTION_CONFIGURATION_FORM_CONFIG}
      setupTitle="Production Accounting Configuration Setup"
      saveSuccessMessage="Production Configuration saved."
    />
  );
}
