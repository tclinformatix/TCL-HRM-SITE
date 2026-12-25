'use client';

import { CrudConfigPage } from '@/core';
import { SALES_CONFIGURATION_CONFIG } from './config/module.config';
import { SALES_CONFIGURATION_FORM_CONFIG } from './config/form.config';
import { salesConfigApi } from './utils/salesConfigApi';

export default function SalesConfigurationPage() {
  return (
    <CrudConfigPage
      config={SALES_CONFIGURATION_CONFIG}
      api={salesConfigApi}
      formConfig={SALES_CONFIGURATION_FORM_CONFIG}
      setupTitle="Sales Accounting Configuration Setup"
      saveSuccessMessage="Sales Configuration saved."
    />
  );
}
