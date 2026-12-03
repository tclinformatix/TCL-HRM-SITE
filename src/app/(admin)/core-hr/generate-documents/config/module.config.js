import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const GENERATE_DOCUMENTS_CONFIG = defineModuleConfig(FEATURE_KEYS.GENERATE_DOCUMENTS, {
  title: 'Document Templates',
  subName: 'Core HR',
  modelName: 'Document Template',
  basePath: '/core-hr/generate-documents',
  apiBasePath: '/api/core_hr/document-templates',
  queryKey: 'generate-documents',
  actions: ['view', 'export'],
  listPermissions: ['view', 'export'],
});

export default GENERATE_DOCUMENTS_CONFIG;
